
/* =========================================================
   K BATTLE ROYALE
   COMBAT SYSTEM
   File: js/combat.js
   ========================================================= */

export class CombatSystem {

    constructor(options = {}) {

        this.scene = options.scene || null;
        this.THREE = options.THREE || null;

        this.weaponSystem = options.weaponSystem || null;
        this.botSystem = options.botSystem || null;

        this.player = options.player || null;

        this.projectiles = [];

        this.enabled = true;

        this.gravity = options.gravity ?? 9.81;

        this.maxProjectiles = options.maxProjectiles ?? 150;

        this.friendlyFire = options.friendlyFire ?? false;

        this.headshotMultiplier = options.headshotMultiplier ?? 2;

        this.stats = {
            shotsFired: 0,
            shotsHit: 0,
            totalDamage: 0,
            headshots: 0,
            kills: 0
        };

        this.callbacks = {
            onShot: options.onShot || (() => {}),
            onHit: options.onHit || (() => {}),
            onHeadshot: options.onHeadshot || (() => {}),
            onKill: options.onKill || (() => {}),
            onImpact: options.onImpact || (() => {}),
            onDamage: options.onDamage || (() => {}),
            onMuzzleFlash: options.onMuzzleFlash || (() => {})
        };

        this.raycast = null;

        if (this.THREE) {
            this.raycast = new this.THREE.Raycaster();
        }

    }


    /* =========================================
       VECTOR HELPERS
       ========================================= */

    vector(x = 0, y = 0, z = 0) {

        if (this.THREE) {
            return new this.THREE.Vector3(x, y, z);
        }

        return { x, y, z };

    }


    normalize(direction) {

        if (this.THREE) {

            return new this.THREE.Vector3(
                direction.x,
                direction.y,
                direction.z
            ).normalize();

        }

        const length = Math.sqrt(
            direction.x ** 2 +
            direction.y ** 2 +
            direction.z ** 2
        );

        if (length === 0) {
            return this.vector(0, 0, -1);
        }

        return this.vector(
            direction.x / length,
            direction.y / length,
            direction.z / length
        );

    }


    /* =========================================
       FIRE
       ========================================= */

    fire(origin, direction, options = {}) {

        if (!this.enabled) return null;

        if (!this.weaponSystem) {
            throw new Error("WeaponSystem is required.");
        }

        if (this.projectiles.length >= this.maxProjectiles) {
            return null;
        }

        const shot = this.weaponSystem.fire({
            origin,
            direction
        });

        if (!shot || !shot.success) {
            return shot;
        }

        const normalizedDirection = this.normalize(direction);

        const projectile = {

            id: crypto.randomUUID(),

            origin: this.vector(
                origin.x,
                origin.y,
                origin.z
            ),

            position: this.vector(
                origin.x,
                origin.y,
                origin.z
            ),

            direction: normalizedDirection,

            speed: options.speed ?? 450,

            range: shot.range,

            travelled: 0,

            damage: shot.damage,

            pellets: shot.pellets || 1,

            weaponId: shot.weaponId,

            owner: options.owner || this.player,

            team: (options.owner || this.player)?.team,

            alive: true,

            timestamp: performance.now(),

            tracer: options.tracer !== false,

            mesh: null

        };

        if (options.hitscan) {

            const result = this.hitscan(projectile);

            this.callbacks.onShot({
                projectile,
                result,
                hitscan: true
            });

            return {
                ...shot,
                projectile,
                result
            };

        }

        this.projectiles.push(projectile);

        this.callbacks.onShot({
            projectile,
            hitscan: false
        });

        this.callbacks.onMuzzleFlash({
            position: projectile.origin,
            weaponId: projectile.weaponId
        });

        return {
            ...shot,
            projectile
        };

    }


    /* =========================================
       HITS CAN
       ========================================= */

    hitscan(projectile) {

        if (!this.raycast || !this.scene) {
            return this.customHitDetection(projectile);
        }

        this.raycast.set(
            projectile.origin,
            projectile.direction
        );

        this.raycast.far = projectile.range;

        const objects = this.getTargetMeshes();

        const intersections = this.raycast.intersectObjects(
            objects,
            true
        );

        for (const intersection of intersections) {

            const target = this.findTargetFromObject(
                intersection.object
            );

            if (!target) continue;

            if (!this.canDamage(projectile, target)) continue;

            const isHeadshot = this.isHeadshot(
                intersection.object,
                intersection.point,
                target
            );

            const result = this.applyDamage(
                projectile,
                target,
                isHeadshot,
                intersection.point
            );

            this.callbacks.onImpact({
                point: intersection.point,
                target,
                result
            });

            return result;

        }

        return {
            hit: false,
            damage: 0
        };

    }


    /* =========================================
       GET TARGET MESHES
       ========================================= */

    getTargetMeshes() {

        const meshes = [];

        if (this.player?.mesh) {
            meshes.push(this.player.mesh);
        }

        if (this.botSystem) {

            for (const bot of this.botSystem.bots) {

                if (bot.alive && bot.mesh) {
                    meshes.push(bot.mesh);
                }

            }

        }

        return meshes;

    }


    /* =========================================
       FIND TARGET
       ========================================= */

    findTargetFromObject(object) {

        let current = object;

        while (current) {

            if (current.userData?.combatTarget) {
                return current.userData.combatTarget;
            }

            current = current.parent;

        }

        return null;

    }


    /* =========================================
       TEAM PROTECTION
       ========================================= */

    canDamage(projectile, target) {

        if (!target || target.alive === false) {
            return false;
        }

        if (
            !this.friendlyFire &&
            projectile.owner &&
            projectile.owner !== target &&
            projectile.team !== undefined &&
            projectile.team === target.team
        ) {
            return false;
        }

        if (projectile.owner === target) {
            return false;
        }

        return true;

    }


    /* =========================================
       HEADSHOT DETECTION
       ========================================= */

    isHeadshot(object, hitPoint, target) {

        if (object.userData?.hitbox === "head") {
            return true;
        }

        if (target.headMesh && object === target.headMesh) {
            return true;
        }

        if (
            target.headPosition &&
            hitPoint &&
            hitPoint.y >= target.headPosition.y - 0.25
        ) {
            return true;
        }

        return false;

    }


    /* =========================================
       DAMAGE
       ========================================= */

    applyDamage(projectile, target, headshot = false, point = null) {

        if (!this.canDamage(projectile, target)) {
            return {
                hit: false,
                damage: 0
            };
        }

        const damage = projectile.damage *
            (headshot ? this.headshotMultiplier : 1);

        const totalDamage = damage * projectile.pellets;

        const previousHealth = target.health;

        if (this.botSystem?.bots.includes(target)) {

            this.botSystem.damageBot(
                target,
                totalDamage,
                projectile.owner
            );

        } else if (typeof target.takeDamage === "function") {

            target.takeDamage(
                totalDamage,
                projectile.owner
            );

        } else {

            target.health = Math.max(
                0,
                target.health - totalDamage
            );

            if (target.health <= 0) {
                target.alive = false;
            }

        }

        const actualDamage = Math.min(
            previousHealth,
            totalDamage
        );

        const killed = target.health <= 0;

        this.stats.shotsHit++;

        this.stats.totalDamage += actualDamage;

        if (headshot) {
            this.stats.headshots++;

            this.callbacks.onHeadshot({
                target,
                damage: actualDamage,
                point
            });
        }

        this.callbacks.onHit({
            target,
            damage: actualDamage,
            headshot,
            point,
            killed
        });

        this.callbacks.onDamage({
            target,
            damage: actualDamage,
            remainingHealth: target.health,
            point
        });

        if (killed) {

            this.stats.kills++;

            this.callbacks.onKill({
                killer: projectile.owner,
                victim: target,
                weaponId: projectile.weaponId,
                headshot
            });

        }

        return {

            hit: true,

            damage: actualDamage,

            headshot,

            killed,

            remainingHealth: target.health

        };

    }


    /* =========================================
       CUSTOM HIT DETECTION
       ========================================= */

    customHitDetection(projectile) {

        if (!this.botSystem) {
            return {
                hit: false,
                damage: 0
            };
        }

        const targets = this.botSystem.bots;

        let nearest = null;

        let nearestDistance = Infinity;

        for (const target of targets) {

            if (!this.canDamage(projectile, target)) continue;

            const dx = target.position.x - projectile.origin.x;

            const dy = target.position.y - projectile.origin.y;

            const dz = target.position.z - projectile.origin.z;

            const distance = Math.sqrt(
                dx * dx + dy * dy + dz * dz
            );

            if (distance > projectile.range) continue;

            const projection =
                dx * projectile.direction.x +
                dy * projectile.direction.y +
                dz * projectile.direction.z;

            if (projection < 0 || projection > projectile.range) {
                continue;
            }

            const closestX =
                projectile.origin.x +
                projectile.direction.x * projection;

            const closestY =
                projectile.origin.y +
                projectile.direction.y * projection;

            const closestZ =
                projectile.origin.z +
                projectile.direction.z * projection;

            const perpendicularDistance = Math.sqrt(
                (target.position.x - closestX) ** 2 +
                (target.position.y + 1 - closestY) ** 2 +
                (target.position.z - closestZ) ** 2
            );

            if (
                perpendicularDistance < 0.65 &&
                projection < nearestDistance
            ) {

                nearest = target;

                nearestDistance = projection;

            }

        }

        if (!nearest) {
            return {
                hit: false,
                damage: 0
            };
        }

        return this.applyDamage(
            projectile,
            nearest,
            false,
            nearest.position
        );

    }


    /* =========================================
       PROJECTILE UPDATE
       ========================================= */

    update(delta) {

        if (!this.enabled) return;

        if (!Number.isFinite(delta) || delta <= 0) return;

        delta = Math.min(delta, 0.1);

        for (let i = this.projectiles.length - 1; i >= 0; i--) {

            const projectile = this.projectiles[i];

            if (!projectile.alive) {

                this.removeProjectile(i);

                continue;

            }

            const movement = projectile.speed * delta;

            if (this.THREE) {

                const step = projectile.direction.clone()
                    .multiplyScalar(movement);

                projectile.position.add(step);

            } else {

                projectile.position.x +=
                    projectile.direction.x * movement;

                projectile.position.y +=
                    projectile.direction.y * movement;

                projectile.position.z +=
                    projectile.direction.z * movement;

            }

            projectile.travelled += movement;

            if (projectile.mesh) {

                projectile.mesh.position.copy(
                    projectile.position
                );

            }

            if (projectile.travelled >= projectile.range) {

                this.removeProjectile(i);

                continue;

            }

            const result = this.customHitDetection(projectile);

            if (result.hit) {

                projectile.alive = false;

                this.callbacks.onImpact({
                    point: projectile.position,
                    result
                });

                this.removeProjectile(i);

            }

        }

    }


    /* =========================================
       REMOVE PROJECTILE
       ========================================= */

    removeProjectile(index) {

        const projectile = this.projectiles[index];

        if (!projectile) return;

        if (projectile.mesh && this.scene) {
            this.scene.remove(projectile.mesh);
        }

        projectile.alive = false;

        this.projectiles.splice(index, 1);

    }


    /* =========================================
       STATISTICS
       ========================================= */

    getStatistics() {

        return {

            ...this.stats,

            accuracy: this.stats.shotsFired > 0
                ? (
                    this.stats.shotsHit /
                    this.stats.shotsFired
                ) * 100
                : 0

        };

    }


    resetStatistics() {

        this.stats = {

            shotsFired: 0,

            shotsHit: 0,

            totalDamage: 0,

            headshots: 0,

            kills: 0

        };

    }


    /* =========================================
       CLEANUP
       ========================================= */

    dispose() {

        this.enabled = false;

        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            this.removeProjectile(i);
        }

        this.projectiles = [];

        this.scene = null;

    }

}
