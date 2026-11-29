
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

export function createEngine() {
    const canvas = document.getElementById('game-canvas');

    if (!canvas) {
        throw new Error('Game canvas not found');
    }

    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0x9bb9ce);
    scene.fog = new THREE.FogExp2(0x9bb9ce, 0.0018);

    const camera = new THREE.PerspectiveCamera(
        65,
        window.innerWidth / window.innerHeight,
        0.1,
        1800
    );

    camera.position.set(0, 3, 8);

    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        stencil: false,
        depth: true
    });

    renderer.setSize(window.innerWidth, window.innerHeight);

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.info.autoReset = true;

    const sky = new Sky();
    sky.scale.setScalar(10000);
    scene.add(sky);

    const skyUniforms = sky.material.uniforms;

    skyUniforms['turbidity'].value = 8;
    skyUniforms['rayleigh'].value = 2.5;
    skyUniforms['mieCoefficient'].value = 0.004;
    skyUniforms['mieDirectionalG'].value = 0.82;

    const sunPosition = new THREE.Vector3();

    const elevation = 24;
    const azimuth = 135;

    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);

    sunPosition.setFromSphericalCoords(1, phi, theta);

    skyUniforms['sunPosition'].value.copy(sunPosition);

    scene.add(new THREE.HemisphereLight(
        0xdceeff,
        0x475344,
        1.6
    ));

    const ambient = new THREE.AmbientLight(
        0xffffff,
        0.35
    );

    scene.add(ambient);

    const sunlight = new THREE.DirectionalLight(
        0xffedcf,
        3.2
    );

    sunlight.position.copy(sunPosition).multiplyScalar(300);

    sunlight.castShadow = true;

    sunlight.shadow.mapSize.set(2048, 2048);

    sunlight.shadow.camera.left = -180;
    sunlight.shadow.camera.right = 180;
    sunlight.shadow.camera.top = 180;
    sunlight.shadow.camera.bottom = -180;

    sunlight.shadow.camera.near = 1;
    sunlight.shadow.camera.far = 650;

    sunlight.shadow.bias = -0.00015;
    sunlight.shadow.normalBias = 0.025;

    sunlight.shadow.radius = 3;

    scene.add(sunlight);

    const fillLight = new THREE.DirectionalLight(
        0x8ebdff,
        0.75
    );

    fillLight.position.set(-100, 70, -100);

    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(
        0xffd4a0,
        0.5
    );

    rimLight.position.set(100, 40, 100);

    scene.add(rimLight);

    const clock = new THREE.Clock();

    const resize = () => {
        const width = window.innerWidth;
        const height = window.innerHeight;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 2)
        );
    };

    window.addEventListener('resize', resize);

    let disposed = false;

    function render() {
        if (disposed) return;

        renderer.render(scene, camera);
    }

    function setQuality(level) {
        const settings = {
            low: {
                pixelRatio: 1,
                shadows: false,
                shadowSize: 512
            },
            medium: {
                pixelRatio: 1.25,
                shadows: true,
                shadowSize: 1024
            },
            high: {
                pixelRatio: 1.75,
                shadows: true,
                shadowSize: 2048
            },
            ultra: {
                pixelRatio: 2,
                shadows: true,
                shadowSize: 4096
            }
        };

        const quality = settings[level] || settings.high;

        renderer.setPixelRatio(
            Math.min(
                window.devicePixelRatio || 1,
                quality.pixelRatio
            )
        );

        renderer.shadowMap.enabled = quality.shadows;

        sunlight.shadow.mapSize.set(
            quality.shadowSize,
            quality.shadowSize
        );

        sunlight.shadow.needsUpdate = true;

        resize();
    }

    function setEnvironment({
        background = 0x9bb9ce,
        fogColor = 0x9bb9ce,
        fogDensity = 0.0018,
        exposure = 1.15
    } = {}) {
        scene.background = new THREE.Color(background);

        scene.fog.color.set(fogColor);
        scene.fog.density = fogDensity;

        renderer.toneMappingExposure = exposure;
    }

    function dispose() {
        disposed = true;

        window.removeEventListener('resize', resize);

        renderer.dispose();
    }

    return {
        THREE,
        scene,
        camera,
        renderer,
        clock,
        sky,
        sunlight,
        ambient,
        render,
        resize,
        setQuality,
        setEnvironment,
        dispose
    };
}
