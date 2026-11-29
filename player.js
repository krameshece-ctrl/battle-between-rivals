
import * as THREE from 'three';

export class Player {
    constructor(engine, options = {}) {
        this.scene = engine.scene;
        this.camera = engine.camera;

        this.position = new THREE.Vector3(
            options.x ?? 0,
            0,
            options.z ?? 0
        );

        this.velocity = new THREE.Vector3();

        this.rotation = 0;
        this.cameraYaw = 0;
        this.cameraPitch = -0.12;

        this.health = 150;
        this.maxHealth = 150;

        this.shield = 0;
        this.maxShield = 150;

        this.speed = 7;
        this.runSpeed = 10;
        this.jumpForce = 8;
        this.gravity = 22;

        this.onGround = true;
        this.isMoving = false;
        this.isRunning = false;
        this.isAiming = false;
        this.isDead = false;

        this.walkTime = 0;
        this.damageFlash = 0;

        this.weapon = null;

        this.radius = 0.48;
        this.height = 1.85;

        this.group = new THREE.Group();
        this.group.position.copy(this.position);

        this.scene.add(this.group);

        this.model = new THREE.Group();
        this.group.add(this.model);

        this.parts = {};

        this.createCharacter();

        this.cameraTarget = new THREE.Vector3();
        this.cameraPosition = new THREE.Vector3();

        this.cameraOffset = new THREE.Vector3(
            0,
            2.5,
            6
        );

        this.cameraDistance = 6;
        this.targetCameraDistance = 6;

        this.muzzlePosition = new THREE.Vector3();

        this.updateCamera(1);
    }

    material(color, roughness = 0.8, metalness = 0.05) {
        return new THREE.MeshStandardMaterial({
            color,
            roughness,
            metalness
        });
    }

    createPart(geometry, material, parent, position) {
        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.set(
            position.x,
            position.y,
            position.z
        );

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        parent.add(mesh);

        return mesh;
    }

    createCharacter() {
        const uniform = this.material(0x273b39);
        const dark = this.material(0x17221f);
        const armor = this.material(0x394a45);
        const skin = this.material(0xb98d70);
        const boots = this.material(0x171a19);
        const visor = new THREE.MeshStandardMaterial({
            color: 0x152a35,
            roughness: 0.18,
            metalness: 0.8
        });

        const body = this.createPart(
            new THREE.CapsuleGeometry(0.34, 0.65, 6, 10),
            uniform,
            this.model,
            { x: 0, y: 1.12, z: 0 }
        );

        body.scale.set(1, 1, 0.78);

        const chest = this.createPart(
            new THREE.BoxGeometry(0.63, 0.48, 0.3),
            armor,
            this.model,
            { x: 0, y: 1.34, z: -0.025 }
        );

        chest.rotation.x = -0.04;

        const belt = this.createPart(
            new THREE.BoxGeometry(0.65, 0.13, 0.33),
            dark,
            this.model,
            { x: 0, y: 0.92, z: 0 }
        );

        const head = this.createPart(
            new THREE.SphereGeometry(0.23, 20, 16),
            skin,
            this.model,
            { x: 0, y: 1.88, z: 0 }
        );

        const helmet = this.createPart(
            new THREE.SphereGeometry(0.265, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.63),
            dark,
            this.model,
            { x: 0, y: 1.97, z: 0 }
        );

        const faceShield = this.createPart(
            new THREE.BoxGeometry(0.29, 0.105, 0.035),
            visor,
            this.model,
            { x: 0, y: 1.88, z: -0.205 }
        );

        const shoulderLeft = this.createPart(
            new THREE.SphereGeometry(0.19, 14, 12),
            armor,
            this.model,
            { x: -0.43, y: 1.48, z: 0 }
        );

        const shoulderRight = this.createPart(
            new THREE.SphereGeometry(0.19, 14, 12),
            armor,
            this.model,
            { x: 0.43, y: 1.48, z: 0 }
        );

        this.parts.leftArm = new THREE.Group();
        this.parts.rightArm = new THREE.Group();

        this.parts.leftArm.position.set(-0.43, 1.43, -0.02);
        this.parts.rightArm.position.set(0.43, 1.43, -0.02);

        this.model.add(this.parts.leftArm);
        this.model.add(this.parts.rightArm);

        this.createPart(
            new THREE.CylinderGeometry(0.105, 0.13, 0.55, 12),
            uniform,
            this.parts.leftArm,
            { x: 0, y: -0.29, z: 0 }
        );

        this.createPart(
            new THREE.CylinderGeometry(0.105, 0.13, 0.55, 12),
            uniform,
            this.parts.rightArm,
            { x: 0, y: -0.29, z: 0 }
        );

        this.parts.leftArm.rotation.x = -0.75;
        this.parts.leftArm.rotation.z = -0.2;

        this.parts.rightArm.rotation.x = -0.95;
        this.parts.rightArm.rotation.z = 0.2;

        this.parts.leftLeg = new THREE.Group();
        this.parts.rightLeg = new THREE.Group();

        this.parts.leftLeg.position.set(-0.19, 0.77, 0);
        this.parts.rightLeg.position.set(0.19, 0.77, 0);

        this.model.add(this.parts.leftLeg);
        this.model.add(this.parts.rightLeg);

        this.createPart(
            new THREE.CylinderGeometry(0.13, 0.105, 0.72, 12),
            dark,
            this.parts.leftLeg,
            { x: 0, y: -0.35, z: 0 }
        );

        this.createPart(
            new THREE.CylinderGeometry(0.13, 0.105, 0.72, 12),
            dark,
            this.parts.rightLeg,
            { x: 0, y: -0.35, z: 0 }
        );

        this.createPart(
            new THREE.BoxGeometry(0.25, 0.16, 0.4),
            boots,
            this.parts.leftLeg,
            { x: 0, y: -0.72, z: -0.08 }
        );

        this.createPart(
            new THREE.BoxGeometry(0.25, 0.16, 0.4),
            boots,
            this.parts.rightLeg,
            { x: 0, y: -0.72, z: -0.08 }
        );

        const backpack = this.createPart(
            new THREE.BoxGeometry(0.42, 0.53, 0.22),
            dark,
            this.model,
            { x: 0, y: 1.32, z: 0.23 }
        );

        backpack.rotation.x = -0.06;

        const sidePouchLeft = this.createPart(
            new THREE.BoxGeometry(0.15, 0.23, 0.14),
            armor,
            this.model,
            { x: -0.36, y: 1.02, z: 0.03 }
        );

        const sidePouchRight = this.createPart(
            new THREE.BoxGeometry(0.15, 0.23, 0.14),
            armor,
            this.model,
            { x: 0.36, y: 1.02, z: 0.03 }
        );

        this.parts.weaponHolder = new THREE.Group();
        this.parts.weaponHolder.position.set(
            0.18,
            1.22,
            -0.48
        );

        this.model.add(this.parts.weaponHolder);

        this.parts.muzzle = new THREE.Object3D();
        this.parts.muzzle.position.set(0, 0, -1);
        this.parts.weaponHolder.add(this.parts.muzzle);

        this.parts.head = head;
        this.parts.helmet = helmet;
        this.parts.body = body;
        this.parts.chest = chest;
        this.parts.shoulderLeft = shoulderLeft;
        this.parts.shoulderRight = shoulderRight;
        this.parts.faceShield = faceShield;
        this.parts.backpack = backpack;
        this.parts.belt = belt;
    }

    setWeapon(weaponObject) {
        while (this.parts.weaponHolder.children.length > 1) {
            const child = this.parts.weaponHolder.children[0];

            this.parts.weaponHolder.remove(child);

            if (child.geometry) child.geometry.dispose();

            if (child.material) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(material => material.dispose());
                } else {
                    child.material.dispose();
                }
            }
        }

        if (!weaponObject) {
            this.weapon = null;
            return;
        }

        this.weapon = weaponObject;

        const weapon = weaponObject.clone(true);

        weapon.position.set(0, 0, 0);
        weapon.rotation.set(0, 0, 0);
        weapon.scale.setScalar(1);

        this.parts.weaponHolder.add(weapon);
    }

    setCameraRotation(yaw, pitch) {
        this.cameraYaw = yaw;

        this.cameraPitch = THREE.MathUtils.clamp(
            pitch,
            -0.85,
            0.55
        );
    }

    setAiming(enabled) {
        this.isAiming = enabled;

        this.targetCameraDistance = enabled ? 3.2 : 6;
    }

    move(input, delta, collisionTest = null) {
        if (this.isDead) return;

        const forward = new THREE.Vector3(
            -Math.sin(this.cameraYaw),
            0,
            -Math.cos(this.cameraYaw)
        );

        const right = new THREE.Vector3(
            Math.cos(this.cameraYaw),
            0,
            -Math.sin(this.cameraYaw)
        );

        const direction = new THREE.Vector3();

        if (input.forward) direction.add(forward);
        if (input.backward) direction.sub(forward);
        if (input.right) direction.add(right);
        if (input.left) direction.sub(right);

        this.isMoving = direction.lengthSq() > 0;

        if (this.isMoving) {
            direction.normalize();

            this.rotation = Math.atan2(
                -direction.x,
                -direction.z
            );
        }

        this.isRunning = Boolean(
            input.sprint && this.isMoving
        );

        const currentSpeed = this.isRunning
            ? this.runSpeed
            : this.speed;

        const targetVelocity = direction.multiplyScalar(currentSpeed);

        const acceleration = Math.min(1, delta * 12);

        this.velocity.x = THREE.MathUtils.lerp(
            this.velocity.x,
            targetVelocity.x,
            acceleration
        );

        this.velocity.z = THREE.MathUtils.lerp(
            this.velocity.z,
            targetVelocity.z,
            acceleration
        );

        if (input.jump && this.onGround) {
            this.velocity.y = this.jumpForce;
            this.onGround = false;
        }

        this.velocity.y -= this.gravity * delta;

        const nextPosition = this.group.position.clone();

        nextPosition.x += this.velocity.x * delta;
        nextPosition.y += this.velocity.y * delta;
        nextPosition.z += this.velocity.z * delta;

        if (collisionTest) {
            const horizontal = collisionTest(
                this.group.position,
                nextPosition,
                this.radius
            );

            if (horizontal === true) {
                nextPosition.x = this.group.position.x;
                nextPosition.z = this.group.position.z;

                this.velocity.x = 0;
                this.velocity.z = 0;
            }
        }

        if (nextPosition.y <= 0) {
            nextPosition.y = 0;
            this.velocity.y = 0;
            this.onGround = true;
        }

        this.group.position.copy(nextPosition);
        this.position.copy(nextPosition);

        this.animateCharacter(delta);

        this.updateCamera(delta);
    }

    animateCharacter(delta) {
        if (this.isMoving) {
            const speed = this.isRunning ? 13 : 9;

            this.walkTime += delta * speed;

            const swing = Math.sin(this.walkTime) * (
                this.isRunning ? 0.65 : 0.42
            );

            this.parts.leftLeg.rotation.x = swing;
            this.parts.rightLeg.rotation.x = -swing;

            this.parts.leftArm.rotation.x = -0.95 - swing * 0.18;
            this.parts.rightArm.rotation.x = -1.05 + swing * 0.18;

            this.model.position.y = Math.abs(
                Math.sin(this.walkTime * 2)
            ) * (this.isRunning ? 0.055 : 0.025);
        } else {
            this.parts.leftLeg.rotation.x = THREE.MathUtils.damp(
                this.parts.leftLeg.rotation.x,
                0,
                8,
                delta
            );

            this.parts.rightLeg.rotation.x = THREE.MathUtils.damp(
                this.parts.rightLeg.rotation.x,
                0,
                8,
                delta
            );

            this.model.position.y = THREE.MathUtils.damp(
                this.model.position.y,
                0,
                8,
                delta
            );
        }

        this.group.rotation.y = THREE.MathUtils.damp(
            this.group.rotation.y,
            this.rotation,
            12,
            delta
        );
    }

    updateCamera(delta) {
        const aimDistance = this.isAiming ? 3.2 : 6;

        this.cameraDistance = THREE.MathUtils.damp(
            this.cameraDistance,
            aimDistance,
            6,
            delta
        );

        const horizontalDistance =
            Math.cos(this.cameraPitch) * this.cameraDistance;

        const verticalDistance =
            Math.sin(this.cameraPitch) * this.cameraDistance;

        const target = this.group.position.clone();

        target.y += 1.5;

        this.cameraTarget.copy(target);

        const desiredPosition = new THREE.Vector3(
            target.x + Math.sin(this.cameraYaw) * horizontalDistance,
            target.y + 2.2 - verticalDistance,
            target.z + Math.cos(this.cameraYaw) * horizontalDistance
        );

        this.cameraPosition.lerp(
            desiredPosition,
            1 - Math.exp(-8 * Math.max(delta, 0))
        );

        this.camera.position.copy(this.cameraPosition);

        this.camera.lookAt(this.cameraTarget);
    }

    takeDamage(amount) {
        if (this.isDead || amount <= 0) return 0;

        let remaining = amount;

        const absorbed = Math.min(
            this.shield,
            remaining
        );

        this.shield -= absorbed;
        remaining -= absorbed;

        this.health = Math.max(
            0,
            this.health - remaining
        );

        this.damageFlash = 1;

        if (this.health <= 0) {
            this.isDead = true;
        }

        return amount;
    }

    heal(amount) {
        if (this.isDead || amount <= 0) return;

        this.health = Math.min(
            this.maxHealth,
            this.health + amount
        );
    }

    addShield(amount) {
        if (this.isDead || amount <= 0) return;

        this.shield = Math.min(
            this.maxShield,
            this.shield + amount
        );
    }

    setShieldCapacity(capacity) {
        this.maxShield = Math.max(0, capacity);

        this.shield = Math.min(
            this.shield,
            this.maxShield
        );
    }

    getMuzzlePosition(target = new THREE.Vector3()) {
        this.parts.muzzle.getWorldPosition(target);

        return target;
    }

    getForwardDirection(target = new THREE.Vector3()) {
        target.set(
            -Math.sin(this.cameraYaw),
            0,
            -Math.cos(this.cameraYaw)
        );

        return target.normalize();
    }

    respawn(position = new THREE.Vector3(0, 0, 0)) {
        this.health = this.maxHealth;
        this.shield = 0;

        this.isDead = false;

        this.velocity.set(0, 0, 0);

        this.group.position.copy(position);
        this.position.copy(position);

        this.onGround = true;
    }

    update(delta) {
        if (this.damageFlash > 0) {
            this.damageFlash = Math.max(
                0,
                this.damageFlash - delta * 3
            );
        }

        this.updateCamera(delta);
    }

    dispose() {
        this.scene.remove(this.group);

        this.group.traverse(object => {
            if (object.geometry) {
                object.geometry.dispose();
            }

            if (object.material) {
                const materials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];

                materials.forEach(material => material.dispose());
            }
        });
    }
}
