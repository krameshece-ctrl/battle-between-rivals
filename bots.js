
/* =========================================================
   K BATTLE ROYALE
   AI BOT SYSTEM
   File: js/bots.js
   ========================================================= */

export class BotSystem {

    constructor(scene, options = {}) {

        this.scene = scene;

        this.maxBots = options.maxBots ?? 40;

        this.bots = [];

        this.player = options.player || null;

        this.onBotDeath = options.onBotDeath || (() => {});
        this.onBotFire = options.onBotFire || (() => {});
        this.onBotDamage = options.onBotDamage || (() => {});

        this.difficulty = options.difficulty || "normal";

        this.enabled = true;

        this.difficultySettings = {
            easy: {
                detectionRange: 35,
                accuracy: 0.35,
                reactionTime: 1.5,
                fireRate: 1.5,
                damageMultiplier: 0.65
            },

            normal: {
                detectionRange: 65,
                accuracy: 0.65,
                reactionTime: 0.8,
                fireRate: 1,
                damageMultiplier: 1
            },

            hard: {
                detectionRange: 95,
                accuracy: 0.85,
                reactionTime: 0.35,
                fireRate: 0.75,
                damageMultiplier: 1.2
            },

            extreme: {
                detectionRange: 130,
                accuracy: 0.95,
                reactionTime: 0.15,
                fireRate: 0.5,
                damageMultiplier: 1.4
            }
        };

        this.settings = this.difficultySettings[this.difficulty];

    }


    /* =========================================
       CREATE BOT
       ========================================= */

    createBot(options = {}) {

        if (this.bots.length >= this.maxBots) {
            return null;
        }

        const bot = {

            id: crypto.randomUUID(),

            name: options.name || "Soldier",

            team: options.team ?? 2,

            health: 150,

            maxHealth: 150,

            alive: true,

            position: {
                x: options.x ?? Math.random() * 100 - 50,
                y: options.y ?? 0,
                z: options.z ?? Math.random() * 100 - 50
            },

            rotation: 0,

            state: "patrol",

            target: null,

            speed: options.speed ?? 4,

            detectionRange: this.settings.detectionRange,

            fireCooldown: 0,

            reactionTimer: 0,

            reloadTimer: 0,

            ammo: 30,

            maxAmmo: 30,

            magazineSize: 30,

            weaponDamage: options.weaponDamage ?? 20,

            accuracy: this.settings.accuracy,

            lastKnownTargetPosition: null,

            patrolTarget: null,

            coverPosition: null,

            kills: 0,

            mesh: options.mesh || null,

            userData: options.userData || {}

        };

        this.bots.push(bot);

        if (bot.mesh) {

            bot.mesh.position.set(
                bot.position.x,
                bot.position.y,
                bot.position.z
            );

        }

        return bot;

    }


    /* =========================================
       CREATE TEAMS
       ========================================= */

    createTeams(spawnPoints = []) {

        const team1 = [];
        const team2 = [];

        for (let i = 0; i < 40; i++) {

            const spawn = spawnPoints[i] || {
                x: Math.random() * 100 - 50,
                y: 0,
                z: Math.random() * 100 - 50
            };

            const team = i < 20 ? 1 : 2;

            const bot = this.createBot({
                name: `Soldier ${i + 1}`,
                team,
                x: spawn.x,
                y: spawn.y,
                z: spawn.z
            });

            if (bot) {

                if (team === 1) {
                    team1.push(bot);
                } else {
                    team2.push(bot);
                }

            }

        }

        return { team1, team2 };

    }


    /* =========================================
       DISTANCE
       ========================================= */

    distance(a, b) {

        const dx = a.position.x - b.position.x;
        const dy = a.position.y - b.position.y;
        const dz = a.position.z - b.position.z;

        return Math.sqrt(dx * dx + dy * dy + dz * dz);

    }


    /* =========================================
       FIND ENEMIES
       ========================================= */

    findNearestEnemy(bot) {

        let nearest = null;

        let nearestDistance = Infinity;

        for (const other of this.bots) {

            if (!other.alive) continue;

            if (other.id === bot.id) continue;

            if (other.team === bot.team) continue;

            const distance = this.distance(bot, other);

            if (
                distance <= bot.detectionRange &&
                distance < nearestDistance
            ) {

                nearest = other;

                nearestDistance = distance;

            }

        }

        // Include the real player if on the opposing team.
        if (
            this.player &&
            this.player.alive !== false &&
            this.player.team !== bot.team
        ) {

            const playerDistance = this.player.position
                ? Math.sqrt(
                    Math.pow(bot.position.x - this.player.position.x, 2) +
                    Math.pow(bot.position.y - this.player.position.y, 2) +
                    Math.pow(bot.position.z - this.player.position.z, 2)
                )
                : Infinity;

            if (
                playerDistance <= bot.detectionRange &&
                playerDistance < nearestDistance
            ) {

                nearest = this.player;

            }

        }

        return nearest;

    }


    /* =========================================
       MOVEMENT
       ========================================= */

    moveTowards(bot, target, delta) {

        if (!target || !target.position) return;

        const dx = target.position.x - bot.position.x;
        const dz = target.position.z - bot.position.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < 0.1) return;

        bot.rotation = Math.atan2(dx, dz);

        const moveDistance = Math.min(
            bot.speed * delta,
            distance
        );

        bot.position.x += (dx / distance) * moveDistance;

        bot.position.z += (dz / distance) * moveDistance;

        this.updateMesh(bot);

    }


    moveToPosition(bot, position, delta) {

        if (!position) return;

        const dx = position.x - bot.position.x;
        const dz = position.z - bot.position.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < 0.5) return;

        bot.rotation = Math.atan2(dx, dz);

        const step = Math.min(
            bot.speed * delta,
            distance
        );

        bot.position.x += dx / distance * step;
        bot.position.z += dz / distance * step;

        this.updateMesh(bot);

    }


    updateMesh(bot) {

        if (!bot.mesh) return;

        bot.mesh.position.set(
            bot.position.x,
            bot.position.y,
            bot.position.z
        );

        bot.mesh.rotation.y = bot.rotation;

    }


    /* =========================================
       PATROL
       ========================================= */

    patrol(bot, delta) {

        if (!bot.patrolTarget) {

            bot.patrolTarget = {

                x: bot.position.x + Math.random() * 30 - 15,

                y: bot.position.y,

                z: bot.position.z + Math.random() * 30 - 15

            };

        }

        const dx = bot.patrolTarget.x - bot.position.x;

        const dz = bot.patrolTarget.z - bot.position.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < 2) {

            bot.patrolTarget = null;

            return;

        }

        this.moveToPosition(
            bot,
            bot.patrolTarget,
            delta
        );

    }


    /* =========================================
       SHOOTING
       ========================================= */

    shoot(bot, target) {

        if (!target || target.alive === false) return false;

        if (bot.fireCooldown > 0) return false;

        if (bot.ammo <= 0) {

            this.startReload(bot);

            return false;

        }

        bot.fireCooldown = this.settings.fireRate * 0.15;

        bot.ammo--;

        const distance = this.distance(bot, target);

        const accuracy = bot.accuracy *
            Math.max(0.2, 1 - distance / bot.detectionRange * 0.35);

        const hit = Math.random() < accuracy;

        if (hit) {

            const damage = bot.weaponDamage *
                this.settings.damageMultiplier;

            this.onBotFire({
                bot,
                target,
                hit: true,
                damage,
                position: { ...bot.position }
            });

            if (target.takeDamage) {

                target.takeDamage(damage, bot);

            } else if (target.health !== undefined) {

                target.health = Math.max(
                    0,
                    target.health - damage
                );

                if (target.health <= 0) {
                    target.alive = false;
                }

            }

        } else {

            this.onBotFire({
                bot,
                target,
                hit: false,
                damage: 0,
                position: { ...bot.position }
            });

        }

        return hit;

    }


    /* =========================================
       RELOAD
       ========================================= */

    startReload(bot) {

        if (bot.reloadTimer > 0) return;

        if (bot.ammo >= bot.maxAmmo) return;

        bot.reloadTimer = 2;

        bot.state = "reload";

    }


    /* =========================================
       DAMAGE
       ========================================= */

    damageBot(bot, amount, attacker = null) {

        if (!bot || !bot.alive) return false;

        if (!Number.isFinite(amount) || amount <= 0) {
            return false;
        }

        bot.health = Math.max(
            0,
            bot.health - amount
        );

        if (attacker && attacker.position) {

            bot.target = attacker;

            bot.lastKnownTargetPosition = {
                ...attacker.position
            };

            bot.state = "combat";

        }

        this.onBotDamage({
            bot,
            attacker,
            damage: amount,
            remainingHealth: bot.health
        });

        if (bot.health <= 0) {

            this.killBot(bot, attacker);

        }

        return true;

    }


    /* =========================================
       DEATH
       ========================================= */

    killBot(bot, killer = null) {

        if (!bot || !bot.alive) return;

        bot.alive = false;

        bot.health = 0;

        bot.state = "dead";

        if (killer) {
            killer.kills = (killer.kills || 0) + 1;
        }

        if (bot.mesh) {
            bot.mesh.visible = false;
        }

        this.onBotDeath({
            bot,
            killer,
            position: { ...bot.position }
        });

    }


    /* =========================================
       BOT UPDATE
       ========================================= */

    update(delta) {

        if (!this.enabled) return;

        if (!Number.isFinite(delta) || delta <= 0) return;

        // Avoid huge simulation jumps after tab suspension.
        delta = Math.min(delta, 0.1);

        for (const bot of this.bots) {

            if (!bot.alive) continue;

            if (bot.fireCooldown > 0) {
                bot.fireCooldown -= delta;
            }

            if (bot.reloadTimer > 0) {

                bot.reloadTimer -= delta;

                if (bot.reloadTimer <= 0) {

                    bot.ammo = bot.maxAmmo;

                    bot.reloadTimer = 0;

                    bot.state = "combat";

                }

                continue;

            }

            const enemy = this.findNearestEnemy(bot);

            if (enemy) {

                bot.target = enemy;

                bot.lastKnownTargetPosition = {
                    ...enemy.position
                };

                bot.state = "combat";

                const distance = this.distance(bot, enemy);

                if (distance > 18) {

                    this.moveTowards(bot, enemy, delta);

                } else {

                    this.shoot(bot, enemy);

                }

            } else {

                bot.target = null;

                bot.state = "patrol";

                this.patrol(bot, delta);

            }

        }

    }


    /* =========================================
       RESPAWN
       ========================================= */

    respawnBot(bot, position) {

        if (!bot) return false;

        bot.health = bot.maxHealth;

        bot.alive = true;

        bot.state = "patrol";

        bot.target = null;

        bot.ammo = bot.maxAmmo;

        bot.reloadTimer = 0;

        bot.fireCooldown = 0;

        bot.position = {
            x: position.x,
            y: position.y ?? 0,
            z: position.z
        };

        if (bot.mesh) {

            bot.mesh.visible = true;

            this.updateMesh(bot);

        }

        return true;

    }


    /* =========================================
       TEAM STATISTICS
       ========================================= */

    getTeamStats(team) {

        const members = this.bots.filter(
            bot => bot.team === team
        );

        return {

            team,

            total: members.length,

            alive: members.filter(
                bot => bot.alive
            ).length,

            dead: members.filter(
                bot => !bot.alive
            ).length,

            totalKills: members.reduce(
                (sum, bot) => sum + bot.kills,
                0
            ),

            totalHealth: members.reduce(
                (sum, bot) => sum + bot.health,
                0
            )

        };

    }


    /* =========================================
       DIFFICULTY
       ========================================= */

    setDifficulty(level) {

        if (!this.difficultySettings[level]) {
            return false;
        }

        this.difficulty = level;

        this.settings = this.difficultySettings[level];

        for (const bot of this.bots) {

            bot.detectionRange = this.settings.detectionRange;

            bot.accuracy = this.settings.accuracy;

        }

        return true;

    }


    /* =========================================
       CLEANUP
       ========================================= */

    removeBot(id) {

        const index = this.bots.findIndex(
            bot => bot.id === id
        );

        if (index === -1) return false;

        const bot = this.bots[index];

        if (bot.mesh) {
            this.scene.remove(bot.mesh);
        }

        this.bots.splice(index, 1);

        return true;

    }


    dispose() {

        this.enabled = false;

        for (const bot of this.bots) {

            if (bot.mesh) {
                this.scene.remove(bot.mesh);
            }

        }

        this.bots = [];

        this.player = null;

    }

}
