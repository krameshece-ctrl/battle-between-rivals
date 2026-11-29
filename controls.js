
import * as THREE from 'three';

export class Controls {
    constructor(camera, canvas, callbacks = {}) {
        this.camera = camera;
        this.canvas = canvas;
        this.callbacks = callbacks;

        this.keys = new Set();

        this.input = {
            forward: false,
            backward: false,
            left: false,
            right: false,
            sprint: false,
            jump: false
        };

        this.mouse = {
            left: false,
            right: false,
            locked: false
        };

        this.joystick = {
            active: false,
            x: 0,
            y: 0,
            pointerId: null
        };

        this.touchLook = {
            active: false,
            pointerId: null,
            x: 0,
            y: 0
        };

        this.yaw = 0;
        this.pitch = -0.12;

        this.sensitivity = 0.0022;
        this.touchSensitivity = 0.006;

        this.enabled = true;

        this.isMobile =
            window.matchMedia('(pointer: coarse)').matches ||
            navigator.maxTouchPoints > 0;

        this.lastTouch = 0;

        this.joystickElement =
            document.getElementById('movement-joystick');

        this.joystickKnob =
            document.getElementById('joystick-knob');

        this.fireButton =
            document.getElementById('mobile-fire');

        this.aimButton =
            document.getElementById('mobile-aim');

        this.reloadButton =
            document.getElementById('mobile-reload');

        this.jumpButton =
            document.getElementById('mobile-jump');

        this.bindKeyboard();
        this.bindMouse();
        this.bindMobile();
    }

    bindKeyboard() {
        window.addEventListener('keydown', event => {
            if (!this.enabled) return;

            const key = event.key.toLowerCase();

            if (
                [
                    'w', 'a', 's', 'd', ' ',
                    'arrowup', 'arrowdown',
                    'arrowleft', 'arrowright'
                ].includes(key)
            ) {
                event.preventDefault();
            }

            if (this.keys.has(key)) return;

            this.keys.add(key);

            if (key === 'r') {
                this.callbacks.reload?.();
            }

            if (key === 'e') {
                this.callbacks.interact?.();
            }

            if (key === 'escape') {
                this.callbacks.pause?.();
            }

            if (key === ' ') {
                this.input.jump = true;
            }

            if (key === 'shift') {
                this.input.sprint = true;
            }

            if (key === 'f') {
                this.callbacks.interact?.();
            }
        });

        window.addEventListener('keyup', event => {
            const key = event.key.toLowerCase();

            this.keys.delete(key);

            if (key === ' ') {
                this.input.jump = false;
            }

            if (key === 'shift') {
                this.input.sprint = false;
            }
        });

        window.addEventListener('blur', () => {
            this.keys.clear();

            this.input.jump = false;
            this.input.sprint = false;

            this.mouse.left = false;
            this.mouse.right = false;

            this.joystick.active = false;
            this.joystick.x = 0;
            this.joystick.y = 0;

            this.updateJoystickVisual();
        });
    }

    bindMouse() {
        this.canvas.addEventListener('click', () => {
            if (
                !this.isMobile &&
                this.enabled &&
                !this.mouse.locked
            ) {
                this.canvas.requestPointerLock?.();
            }
        });

        document.addEventListener('pointerlockchange', () => {
            this.mouse.locked =
                document.pointerLockElement === this.canvas;
        });

        document.addEventListener('mousemove', event => {
            if (
                !this.enabled ||
                !this.mouse.locked
            ) return;

            this.rotateCamera(
                event.movementX,
                event.movementY,
                this.sensitivity
            );
        });

        this.canvas.addEventListener('mousedown', event => {
            if (!this.enabled || this.isMobile) return;

            if (event.button === 0) {
                this.mouse.left = true;
                this.callbacks.fireStart?.();
            }

            if (event.button === 2) {
                this.mouse.right = true;
                this.callbacks.aim?.(true);
            }
        });

        window.addEventListener('mouseup', event => {
            if (event.button === 0) {
                this.mouse.left = false;
                this.callbacks.fireStop?.();
            }

            if (event.button === 2) {
                this.mouse.right = false;
                this.callbacks.aim?.(false);
            }
        });

        this.canvas.addEventListener('contextmenu', event => {
            event.preventDefault();
        });
    }

    bindMobile() {
        if (!this.isMobile) return;

        document.getElementById('mobile-controls')
            ?.classList.remove('hidden');

        if (this.joystickElement) {
            this.joystickElement.addEventListener(
                'pointerdown',
                event => this.joystickStart(event)
            );

            window.addEventListener(
                'pointermove',
                event => this.joystickMove(event)
            );

            window.addEventListener(
                'pointerup',
                event => this.joystickEnd(event)
            );

            window.addEventListener(
                'pointercancel',
                event => this.joystickEnd(event)
            );
        }

        this.bindActionButton(
            this.fireButton,
            () => this.callbacks.fireStart?.(),
            () => this.callbacks.fireStop?.()
        );

        this.bindActionButton(
            this.aimButton,
            () => this.callbacks.aim?.(true),
            () => this.callbacks.aim?.(false)
        );

        this.bindActionButton(
            this.reloadButton,
            () => this.callbacks.reload?.()
        );

        this.bindActionButton(
            this.jumpButton,
            () => {
                this.input.jump = true;
            },
            () => {
                this.input.jump = false;
            }
        );

        const gameArea = document.getElementById('game-container');

        gameArea?.addEventListener('pointerdown', event => {
            if (!this.enabled || event.pointerType !== 'touch') return;

            if (
                this.joystickElement?.contains(event.target) ||
                document.getElementById('mobile-actions')
                    ?.contains(event.target)
            ) {
                return;
            }

            if (event.clientX < window.innerWidth * 0.35) return;

            this.touchLook.active = true;
            this.touchLook.pointerId = event.pointerId;
            this.touchLook.x = event.clientX;
            this.touchLook.y = event.clientY;

            gameArea.setPointerCapture?.(event.pointerId);
        });

        gameArea?.addEventListener('pointermove', event => {
            if (
                !this.enabled ||
                !this.touchLook.active ||
                this.touchLook.pointerId !== event.pointerId
            ) return;

            const dx = event.clientX - this.touchLook.x;
            const dy = event.clientY - this.touchLook.y;

            this.touchLook.x = event.clientX;
            this.touchLook.y = event.clientY;

            this.rotateCamera(
                dx,
                dy,
                this.touchSensitivity
            );
        });

        const stopLook = event => {
            if (
                this.touchLook.pointerId !== event.pointerId
            ) return;

            this.touchLook.active = false;
            this.touchLook.pointerId = null;
        };

        gameArea?.addEventListener('pointerup', stopLook);
        gameArea?.addEventListener('pointercancel', stopLook);
    }

    bindActionButton(element, start, stop = null) {
        if (!element) return;

        element.addEventListener('pointerdown', event => {
            if (!this.enabled) return;

            event.preventDefault();
            event.stopPropagation();

            element.setPointerCapture?.(event.pointerId);

            start?.();
        });

        const end = event => {
            event.preventDefault();

            stop?.();
        };

        element.addEventListener('pointerup', end);
        element.addEventListener('pointercancel', end);
        element.addEventListener('lostpointercapture', end);
    }

    joystickStart(event) {
        if (!this.enabled) return;

        event.preventDefault();

        this.joystick.active = true;
        this.joystick.pointerId = event.pointerId;

        this.joystickElement.setPointerCapture?.(
            event.pointerId
        );

        this.joystickMove(event);
    }

    joystickMove(event) {
        if (
            !this.joystick.active ||
            this.joystick.pointerId !== event.pointerId
        ) return;

        const rect = this.joystickElement.getBoundingClientRect();

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const maxDistance = rect.width * 0.34;

        let dx = event.clientX - centerX;
        let dy = event.clientY - centerY;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > maxDistance) {
            dx = dx / distance * maxDistance;
            dy = dy / distance * maxDistance;
        }

        this.joystick.x = dx / maxDistance;
        this.joystick.y = dy / maxDistance;

        this.updateJoystickVisual(dx, dy);
    }

    joystickEnd(event) {
        if (
            this.joystick.pointerId !== event.pointerId
        ) return;

        this.joystick.active = false;
        this.joystick.pointerId = null;

        this.joystick.x = 0;
        this.joystick.y = 0;

        this.updateJoystickVisual();
    }

    updateJoystickVisual(dx = 0, dy = 0) {
        if (!this.joystickKnob) return;

        this.joystickKnob.style.transform =
            `translate(${dx}px, ${dy}px)`;
    }

    rotateCamera(dx, dy, sensitivity) {
        this.yaw -= dx * sensitivity;
        this.pitch -= dy * sensitivity;

        this.pitch = THREE.MathUtils.clamp(
            this.pitch,
            -0.85,
            0.55
        );

        this.callbacks.cameraRotate?.(
            this.yaw,
            this.pitch
        );
    }

    update() {
        if (!this.enabled) {
            return this.getInput();
        }

        this.input.forward =
            this.keys.has('w') ||
            this.keys.has('arrowup') ||
            this.joystick.y < -0.2;

        this.input.backward =
            this.keys.has('s') ||
            this.keys.has('arrowdown') ||
            this.joystick.y > 0.2;

        this.input.left =
            this.keys.has('a') ||
            this.keys.has('arrowleft') ||
            this.joystick.x < -0.2;

        this.input.right =
            this.keys.has('d') ||
            this.keys.has('arrowright') ||
            this.joystick.x > 0.2;

        this.input.sprint =
            this.keys.has('shift');

        return this.getInput();
    }

    getInput() {
        return {
            ...this.input,
            firing: this.mouse.left,
            aiming: this.mouse.right,
            joystickX: this.joystick.x,
            joystickY: this.joystick.y
        };
    }

    setEnabled(enabled) {
        this.enabled = enabled;

        if (!enabled) {
            this.mouse.left = false;
            this.mouse.right = false;

            this.input.jump = false;
            this.input.sprint = false;

            this.callbacks.fireStop?.();
            this.callbacks.aim?.(false);

            this.joystick.active = false;
            this.joystick.x = 0;
            this.joystick.y = 0;

            this.updateJoystickVisual();

            if (document.pointerLockElement) {
                document.exitPointerLock?.();
            }
        }
    }

    dispose() {
        this.setEnabled(false);
    }
}
