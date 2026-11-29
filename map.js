
/* =========================================================
   K BATTLE ROYALE
   BATTLEFIELD MAP SYSTEM
   File: js/map.js
   ========================================================= */

export class GameMap {

    constructor(THREE, scene, options = {}) {

        if (!THREE || !scene) {
            throw new Error("Three.js and scene are required.");
        }

        this.THREE = THREE;
        this.scene = scene;

        this.size = options.size ?? 1200;
        this.segments = options.segments ?? 100;

        this.maxTrees = options.maxTrees ?? 350;
        this.maxRocks = options.maxRocks ?? 100;

        this.seed = options.seed ?? 12345;

        this.objects = [];
        this.colliders = [];
        this.spawnPoints = [];

        this.ground = null;

        this.materials = {};

        this.randomState = this.seed;

        this.initializeMaterials();

    }


    /* =========================================
       SEEDED RANDOM
       ========================================= */

    random() {

        this.randomState =
            (this.randomState * 16807) % 2147483647;

        return (this.randomState - 1) / 2147483646;

    }


    randomRange(min, max) {

        return min + this.random() * (max - min);

    }


    /* =========================================
       MATERIALS
       ========================================= */

    initializeMaterials() {

        const T = this.THREE;

        this.materials.grass = new T.MeshStandardMaterial({
            color: 0x526d39,
            roughness: 1
        });

        this.materials.dirt = new T.MeshStandardMaterial({
            color: 0x796247,
            roughness: 1
        });

        this.materials.rock = new T.MeshStandardMaterial({
            color: 0x777873,
            roughness: 0.95
        });

        this.materials.bark = new T.MeshStandardMaterial({
            color: 0x493020,
            roughness: 1
        });

        this.materials.leaves = new T.MeshStandardMaterial({
            color: 0x294b27,
            roughness: 1
        });

        this.materials.leaves2 = new T.MeshStandardMaterial({
            color: 0x466b35,
            roughness: 1
        });

        this.materials.water = new T.MeshStandardMaterial({
            color: 0x245d75,
            roughness: 0.2,
            metalness: 0.25,
            transparent: true,
            opacity: 0.85
        });

        this.materials.concrete = new T.MeshStandardMaterial({
            color: 0x777873,
            roughness: 0.9
        });

        this.materials.roof = new T.MeshStandardMaterial({
            color: 0x443b35,
            roughness: 0.9
        });

    }


    /* =========================================
       TERRAIN HEIGHT
       ========================================= */

    getHeight(x, z) {

        const hills =
            Math.sin(x * 0.008) * 13 +
            Math.cos(z * 0.009) * 11;

        const smallHills =
            Math.sin(x * 0.025 + z * 0.018) * 3;

        const detail =
            Math.sin(x * 0.07) *
            Math.cos(z * 0.06) * 1.2;

        const mountainDistance = Math.sqrt(
            (x - 350) ** 2 +
            (z + 250) ** 2
        );

        const mountain = Math.max(
            0,
            1 - mountainDistance / 300
        ) * 95;

        return hills + smallHills + detail + mountain;

    }


    /* =========================================
       TERRAIN GENERATION
       ========================================= */

    createTerrain() {

        const T = this.THREE;

        const geometry = new T.PlaneGeometry(
            this.size,
            this.size,
            this.segments,
            this.segments
        );

        const positions = geometry.attributes.position;

        for (let i = 0; i < positions.count; i++) {

            const x = positions.getX(i);
            const z = -positions.getY(i);

            positions.setZ(
                i,
                this.getHeight(x, z)
            );

        }

        geometry.computeVertexNormals();

        this.ground = new T.Mesh(
            geometry,
            this.materials.grass
        );

        this.ground.rotation.x = -Math.PI / 2;

        this.ground.receiveShadow = true;

        this.ground.name = "BattlefieldTerrain";

        this.scene.add(this.ground);

        this.objects.push(this.ground);

        return this.ground;

    }


    /* =========================================
       ADD OBJECT
       ========================================= */

    addObject(object, collision = false) {

        this.scene.add(object);

        this.objects.push(object);

        if (collision) {

            this.colliders.push(object);

        }

        return object;

    }


    /* =========================================
       TREE GENERATION
       ========================================= */

    createTree(x, z, scale = 1) {

        const T = this.THREE;

        const tree = new T.Group();

        const height = this.randomRange(5, 9) * scale;

        const trunk = new T.Mesh(
            new T.CylinderGeometry(
                0.25 * scale,
                0.45 * scale,
                height * 0.45,
                8
            ),
            this.materials.bark
        );

        trunk.position.y = height * 0.225;

        trunk.castShadow = true;

        tree.add(trunk);

        const foliage = new T.Group();

        const layers = 3;

        for (let i = 0; i < layers; i++) {

            const radius = (3 - i * 0.65) * scale;

            const leaves = new T.Mesh(
                new T.ConeGeometry(
                    radius,
                    height * 0.45,
                    9
                ),
                i % 2 === 0
                    ? this.materials.leaves
                    : this.materials.leaves2
            );

            leaves.position.y =
                height * 0.4 + i * height * 0.16;

            leaves.castShadow = true;

            foliage.add(leaves);

        }

        tree.add(foliage);

        tree.position.set(
            x,
            this.getHeight(x, z),
            z
        );

        tree.rotation.y = this.randomRange(0, Math.PI * 2);

        tree.scale.setScalar(scale);

        tree.userData.mapType = "tree";

        return this.addObject(tree, true);

    }


    createForest() {

        let created = 0;

        let attempts = 0;

        while (
            created < this.maxTrees &&
            attempts < this.maxTrees * 5
        ) {

            attempts++;

            const x = this.randomRange(
                -this.size / 2,
                this.size / 2
            );

            const z = this.randomRange(
                -this.size / 2,
                this.size / 2
            );

            // Leave the central combat zone relatively open.
            if (Math.abs(x) < 65 && Math.abs(z) < 65) {
                continue;
            }

            const scale = this.randomRange(0.7, 1.5);

            this.createTree(x, z, scale);

            created++;

        }

    }


    /* =========================================
       ROCK GENERATION
       ========================================= */

    createRock(x, z, scale = 1) {

        const T = this.THREE;

        const geometry = new T.DodecahedronGeometry(
            this.randomRange(1.2, 3) * scale,
            1
        );

        const rock = new T.Mesh(
            geometry,
            this.materials.rock
        );

        rock.position.set(
            x,
            this.getHeight(x, z) + scale,
            z
        );

        rock.rotation.set(
            this.randomRange(0, 0.5),
            this.randomRange(0, Math.PI),
            this.randomRange(0, 0.5)
        );

        rock.scale.y = this.randomRange(0.7, 1.5);

        rock.castShadow = true;
        rock.receiveShadow = true;

        rock.userData.mapType = "rock";

        return this.addObject(rock, true);

    }


    createRocks() {

        for (let i = 0; i < this.maxRocks; i++) {

            const x = this.randomRange(
                -this.size / 2,
                this.size / 2
            );

            const z = this.randomRange(
                -this.size / 2,
                this.size / 2
            );

            this.createRock(
                x,
                z,
                this.randomRange(0.7, 1.5)
            );

        }

    }


    /* =========================================
       ROAD GENERATION
       ========================================= */

    createRoad(x, z, width, length, rotation = 0) {

        const T = this.THREE;

        const road = new T.Mesh(
            new T.PlaneGeometry(width, length),
            this.materials.dirt
        );

        road.rotation.x = -Math.PI / 2;

        road.rotation.z = rotation;

        road.position.set(
            x,
            this.getHeight(x, z) + 0.15,
            z
        );

        road.receiveShadow = true;

        road.userData.mapType = "road";

        return this.addObject(road);

    }


    createRoadNetwork() {

        this.createRoad(0, 0, 18, this.size * 0.9);

        this.createRoad(0, 0, 18, this.size * 0.9, Math.PI / 2);

        this.createRoad(250, 250, 12, 300, Math.PI / 4);

        this.createRoad(-250, -250, 12, 300, Math.PI / 4);

    }


    /* =========================================
       BUILDING GENERATION
       ========================================= */

    createBuilding(x, z, width = 18, depth = 18, height = 12) {

        const T = this.THREE;

        const building = new T.Group();

        const walls = new T.Mesh(
            new T.BoxGeometry(width, height, depth),
            this.materials.concrete
        );

        walls.position.y = height / 2;

        walls.castShadow = true;
        walls.receiveShadow = true;

        building.add(walls);

        const roof = new T.Mesh(
            new T.BoxGeometry(
                width + 1,
                1,
                depth + 1
            ),
            this.materials.roof
        );

        roof.position.y = height + 0.5;

        roof.castShadow = true;

        building.add(roof);

        building.position.set(
            x,
            this.getHeight(x, z),
            z
        );

        building.userData.mapType = "building";

        building.userData.collider = {
            x,
            z,
            width,
            depth,
            height
        };

        return this.addObject(building, true);

    }


    /* =========================================
       WATER BODY
       ========================================= */

    createLake(x, z, width = 100, depth = 70) {

        const T = this.THREE;

        const water = new T.Mesh(
            new T.PlaneGeometry(width, depth),
            this.materials.water
        );

        water.rotation.x = -Math.PI / 2;

        water.position.set(
            x,
            this.getHeight(x, z) + 0.4,
            z
        );

        water.receiveShadow = true;

        water.userData.mapType = "water";

        return this.addObject(water);

    }


    /* =========================================
       SPAWN POINTS
       ========================================= */

    generateSpawnPoints() {

        this.spawnPoints = [];

        const radius = 100;

        for (let team = 1; team <= 2; team++) {

            for (let i = 0; i < 20; i++) {

                const angle =
                    (i / 20) * Math.PI * 2;

                const distance =
                    radius + this.randomRange(-12, 12);

                const centerX = team === 1 ? -180 : 180;

                const x = centerX +
                    Math.cos(angle) * distance;

                const z =
                    Math.sin(angle) * distance;

                this.spawnPoints.push({

                    team,

                    x,

                    y: this.getHeight(x, z),

                    z

                });

            }

        }

        return this.spawnPoints;

    }


    getTeamSpawnPoints(team) {

        return this.spawnPoints.filter(
            point => point.team === team
        );

    }


    /* =========================================
       MAP BOUNDARIES
       ========================================= */

    isInsideMap(x, z) {

        const half = this.size / 2;

        return (
            x >= -half &&
            x <= half &&
            z >= -half &&
            z <= half
        );

    }


    clampPosition(position, margin = 5) {

        const half = this.size / 2 - margin;

        position.x = Math.max(
            -half,
            Math.min(half, position.x)
        );

        position.z = Math.max(
            -half,
            Math.min(half, position.z)
        );

        return position;

    }


    /* =========================================
       COLLISION QUERY
       ========================================= */

    checkCollision(position, radius = 0.8) {

        for (const object of this.colliders) {

            if (!object.visible) continue;

            if (object.userData.mapType === "building") {

                const box = object.userData.collider;

                if (
                    Math.abs(position.x - box.x) <
                        box.width / 2 + radius &&
                    Math.abs(position.z - box.z) <
                        box.depth / 2 + radius
                ) {

                    return true;

                }

            }

            if (object.userData.mapType === "tree") {

                const dx = position.x - object.position.x;

                const dz = position.z - object.position.z;

                const distance = Math.sqrt(
                    dx * dx + dz * dz
                );

                if (distance < 0.9 * object.scale.x + radius) {
                    return true;
                }

            }

        }

        return false;

    }


    /* =========================================
       MAP GENERATION
       ========================================= */

    generate() {

        this.createTerrain();

        this.createRoadNetwork();

        this.createForest();

        this.createRocks();

        this.createBuilding(-100, -100, 25, 25, 14);

        this.createBuilding(-130, -90, 20, 20, 10);

        this.createBuilding(120, 100, 30, 25, 18);

        this.createBuilding(150, 100, 22, 20, 12);

        this.createBuilding(0, 180, 28, 28, 15);

        this.createLake(350, 100, 130, 100);

        this.generateSpawnPoints();

        return {
            terrain: this.ground,
            objects: this.objects,
            spawnPoints: this.spawnPoints,
            size: this.size
        };

    }


    /* =========================================
       CLEANUP
       ========================================= */

    dispose() {

        for (const object of this.objects) {

            this.scene.remove(object);

            object.traverse?.(child => {

                if (child.geometry) {
                    child.geometry.dispose();
                }

            });

        }

        this.objects = [];

        this.colliders = [];

        this.spawnPoints = [];

        this.ground = null;

    }

}
