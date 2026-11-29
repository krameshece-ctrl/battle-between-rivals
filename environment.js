
/* =========================================================
   K BATTLE ROYALE
   ENVIRONMENT AND ATMOSPHERE SYSTEM
   File: js/environment.js
   ========================================================= */

export class EnvironmentSystem {

    constructor(THREE, scene, renderer, options = {}) {

        if (!THREE || !scene || !renderer) {
            throw new Error(
                "Three.js, scene and renderer are required."
            );
        }

        this.THREE = THREE;
        this.scene = scene;
        this.renderer = renderer;

        this.timeOfDay = options.timeOfDay ?? 14;

        this.weather = "clear";

        this.windStrength = 1;

        this.rainParticles = null;
        this.rainVelocity = null;

        this.clouds = [];

        this.sun = null;
        this.ambient = null;

        this.sky = null;

        this.enabled = true;

        this.initialize();

    }


    /* =========================================
       INITIALIZE
       ========================================= */

    initialize() {

        this.createSky();

        this.createLighting();

        this.createSun();

        this.createFog();

        this.applyTimeOfDay(this.timeOfDay);

    }


    /* =========================================
       SKY
       ========================================= */

    createSky() {

        const T = this.THREE;

        const geometry = new T.SphereGeometry(
            5000,
            32,
            24
        );

        const material = new T.ShaderMaterial({

            side: T.BackSide,

            uniforms: {

                topColor: {
                    value: new T.Color(0x2877bd)
                },

                bottomColor: {
                    value: new T.Color(0xb8d7ed)
                },

                offset: {
                    value: 400
                },

                exponent: {
                    value: 0.7
                }

            },

            vertexShader: `
                varying vec3 vWorldPosition;

                void main() {

                    vec4 worldPosition =
                        modelMatrix * vec4(position, 1.0);

                    vWorldPosition = worldPosition.xyz;

                    gl_Position =
                        projectionMatrix *
                        modelViewMatrix *
                        vec4(position, 1.0);

                }
            `,

            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 bottomColor;

                uniform float offset;
                uniform float exponent;

                varying vec3 vWorldPosition;

                void main() {

                    float h = normalize(vWorldPosition).y;

                    float factor = max(
                        pow(
                            max(h + offset / 5000.0, 0.0),
                            exponent
                        ),
                        0.0
                    );

                    gl_FragColor = vec4(
                        mix(bottomColor, topColor, factor),
                        1.0
                    );

                }
            `

        });

        this.sky = new T.Mesh(
            geometry,
            material
        );

        this.scene.add(this.sky);

    }


    /* =========================================
       LIGHTING
       ========================================= */

    createLighting() {

        const T = this.THREE;

        this.ambient = new T.HemisphereLight(
            0xc9e4ff,
            0x4b5138,
            1.2
        );

        this.scene.add(this.ambient);

        this.sun = new T.DirectionalLight(
            0xfff0d5,
            3
        );

        this.sun.position.set(
            150,
            300,
            100
        );

        this.sun.castShadow = true;

        this.sun.shadow.mapSize.width = 4096;

        this.sun.shadow.mapSize.height = 4096;

        this.sun.shadow.camera.left = -600;

        this.sun.shadow.camera.right = 600;

        this.sun.shadow.camera.top = 600;

        this.sun.shadow.camera.bottom = -600;

        this.sun.shadow.camera.near = 1;

        this.sun.shadow.camera.far = 1200;

        this.sun.shadow.bias = -0.0001;

        this.sun.shadow.normalBias = 0.03;

        this.scene.add(this.sun);

        this.sunTarget = new T.Object3D();

        this.sunTarget.position.set(0, 0, 0);

        this.scene.add(this.sunTarget);

        this.sun.target = this.sunTarget;

        this.renderer.shadowMap.enabled = true;

        this.renderer.shadowMap.type =
            T.PCFSoftShadowMap;

    }


    /* =========================================
       SUN
       ========================================= */

    createSun() {

        const T = this.THREE;

        const geometry = new T.SphereGeometry(
            35,
            24,
            24
        );

        const material = new T.MeshBasicMaterial({
            color: 0xfff2c0
        });

        this.sunVisual = new T.Mesh(
            geometry,
            material
        );

        this.scene.add(this.sunVisual);

    }


    /* =========================================
       FOG
       ========================================= */

    createFog() {

        this.scene.fog = new this.THREE.FogExp2(
            0xc8d9e5,
            0.00045
        );

    }


    /* =========================================
       TIME OF DAY
       ========================================= */

    applyTimeOfDay(hour) {

        const T = this.THREE;

        this.timeOfDay = Math.max(
            0,
            Math.min(24, hour)
        );

        const angle =
            ((this.timeOfDay - 6) / 24) *
            Math.PI * 2;

        const sunHeight = Math.sin(angle);

        const sunHorizontal = Math.cos(angle);

        const sunPosition = new T.Vector3(
            sunHorizontal * 400,
            Math.max(-100, sunHeight * 450),
            -150
        );

        this.sun.position.copy(sunPosition);

        this.sunVisual.position.copy(
            sunPosition.clone().multiplyScalar(3)
        );

        const daylight = Math.max(
            0.05,
            Math.sin(angle)
        );

        this.sun.intensity = 0.15 + daylight * 3;

        this.ambient.intensity =
            0.25 + daylight * 1.1;

        const skyColor = new T.Color();

        const bottomColor = new T.Color();

        if (this.timeOfDay >= 5 && this.timeOfDay < 7) {

            skyColor.set(0xf08a56);
            bottomColor.set(0xf3bd85);

        } else if (
            this.timeOfDay >= 7 &&
            this.timeOfDay < 17
        ) {

            skyColor.set(0x2877bd);
            bottomColor.set(0xb8d7ed);

        } else if (
            this.timeOfDay >= 17 &&
            this.timeOfDay < 19
        ) {

            skyColor.set(0xf07843);
            bottomColor.set(0xf2b18a);

        } else {

            skyColor.set(0x07132f);
            bottomColor.set(0x263c57);

        }

        this.sky.material.uniforms.topColor.value =
            skyColor;

        this.sky.material.uniforms.bottomColor.value =
            bottomColor;

        if (this.scene.fog) {

            this.scene.fog.color.copy(
                bottomColor
            );

        }

        this.sunVisual.visible =
            sunHeight > -0.1;

    }


    /* =========================================
       WEATHER
       ========================================= */

    setWeather(weather) {

        const validWeather = [
            "clear",
            "cloudy",
            "rain",
            "storm",
            "fog"
        ];

        if (!validWeather.includes(weather)) {
            return false;
        }

        this.weather = weather;

        const T = this.THREE;

        switch (weather) {

            case "clear":

                this.scene.fog.density = 0.00045;

                this.sun.intensity = 3;

                break;

            case "cloudy":

                this.scene.fog.density = 0.0007;

                this.sun.intensity = 1.6;

                break;

            case "rain":

                this.scene.fog.density = 0.001;

                this.sun.intensity = 1.1;

                this.createRain();

                break;

            case "storm":

                this.scene.fog.density = 0.0015;

                this.sun.intensity = 0.5;

                this.createRain();

                break;

            case "fog":

                this.scene.fog.density = 0.003;

                this.sun.intensity = 1.2;

                break;

        }

        if (
            weather !== "rain" &&
            weather !== "storm"
        ) {

            this.removeRain();

        }

        return true;

    }


    /* =========================================
       RAIN
       ========================================= */

    createRain() {

        if (this.rainParticles) return;

        const T = this.THREE;

        const count = 5000;

        const positions = new Float32Array(count * 3);

        this.rainVelocity = new Float32Array(count);

        for (let i = 0; i < count; i++) {

            positions[i * 3] =
                (Math.random() - 0.5) * 500;

            positions[i * 3 + 1] =
                Math.random() * 200;

            positions[i * 3 + 2] =
                (Math.random() - 0.5) * 500;

            this.rainVelocity[i] =
                20 + Math.random() * 30;

        }

        const geometry = new T.BufferGeometry();

        geometry.setAttribute(
            "position",
            new T.BufferAttribute(positions, 3)
        );

        const material = new T.PointsMaterial({

            color: 0xc8e6ff,

            size: 0.12,

            transparent: true,

            opacity: 0.65

        });

        this.rainParticles = new T.Points(
            geometry,
            material
        );

        this.scene.add(this.rainParticles);

    }


    /* =========================================
       REMOVE RAIN
       ========================================= */

    removeRain() {

        if (!this.rainParticles) return;

        this.scene.remove(this.rainParticles);

        this.rainParticles.geometry.dispose();

        this.rainParticles.material.dispose();

        this.rainParticles = null;

        this.rainVelocity = null;

    }


    /* =========================================
       CLOUDS
       ========================================= */

    createCloud(x, y, z, scale = 1) {

        const T = this.THREE;

        const group = new T.Group();

        const material = new T.MeshStandardMaterial({

            color: 0xffffff,

            roughness: 1,

            transparent: true,

            opacity: 0.8

        });

        for (let i = 0; i < 6; i++) {

            const cloud = new T.Mesh(

                new T.SphereGeometry(
                    8 + Math.random() * 8,
                    12,
                    10
                ),

                material

            );

            cloud.position.set(
                Math.random() * 20 - 10,
                Math.random() * 5,
                Math.random() * 12 - 6
            );

            cloud.scale.y = 0.45;

            group.add(cloud);

        }

        group.position.set(x, y, z);

        group.scale.setScalar(scale);

        group.userData.windSpeed =
            0.5 + Math.random();

        this.scene.add(group);

        this.clouds.push(group);

        return group;

    }


    generateClouds(count = 20) {

        for (let i = 0; i < count; i++) {

            this.createCloud(

                (Math.random() - 0.5) * 3000,

                150 + Math.random() * 250,

                (Math.random() - 0.5) * 3000,

                0.8 + Math.random() * 2

            );

        }

    }


    /* =========================================
       UPDATE
       ========================================= */

    update(delta) {

        if (!this.enabled) return;

        if (!Number.isFinite(delta) || delta <= 0) return;

        delta = Math.min(delta, 0.1);

        // Rain simulation
        if (this.rainParticles) {

            const positions =
                this.rainParticles.geometry.attributes.position;

            for (let i = 0; i < positions.count; i++) {

                let y = positions.getY(i);

                y -= this.rainVelocity[i] * delta;

                if (y < 0) {

                    y = 200;

                }

                positions.setY(i, y);

            }

            positions.needsUpdate = true;

        }

        // Cloud movement
        for (const cloud of this.clouds) {

            cloud.position.x +=
                cloud.userData.windSpeed *
                this.windStrength *
                delta;

            if (cloud.position.x > 1700) {

                cloud.position.x = -1700;

            }

        }

    }


    /* =========================================
       WIND
       ========================================= */

    setWind(strength) {

        if (!Number.isFinite(strength)) return;

        this.windStrength = Math.max(
            0,
            Math.min(10, strength)
        );

    }


    /* =========================================
       DAY/NIGHT
       ========================================= */

    setTime(hour) {

        this.applyTimeOfDay(hour);

    }


    /* =========================================
       CLEANUP
       ========================================= */

    dispose() {

        this.enabled = false;

        this.removeRain();

        for (const cloud of this.clouds) {

            this.scene.remove(cloud);

            cloud.traverse(object => {

                if (object.geometry) {
                    object.geometry.dispose();
                }

            });

        }

        this.clouds = [];

        if (this.sky) {

            this.scene.remove(this.sky);

            this.sky.geometry.dispose();

            this.sky.material.dispose();

        }

        if (this.sunVisual) {

            this.scene.remove(this.sunVisual);

            this.sunVisual.geometry.dispose();

            this.sunVisual.material.dispose();

        }

        if (this.sun) {
            this.scene.remove(this.sun);
        }

        if (this.ambient) {
            this.scene.remove(this.ambient);
        }

        if (this.sunTarget) {
            this.scene.remove(this.sunTarget);
        }

    }

}
