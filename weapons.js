
/* =========================================================
   K BATTLE ROYALE
   WEAPON SYSTEM
   File: js/weapons.js
   Created for: KRITHIK
   ========================================================= */

export const WEAPONS = {
    fists: {
        id: "fists",
        name: "Combat Fists",
        type: "Melee",
        damage: 18,
        fireRate: 450,
        magazine: Infinity,
        reserve: Infinity,
        reloadTime: 0,
        range: 2.5,
        accuracy: 100,
        recoil: 0,
        price: 0,
        description: "Basic close-range combat weapon."
    },

    pistol: {
        id: "pistol",
        name: "Desert Eagle",
        type: "Pistol",
        damage: 45,
        fireRate: 350,
        magazine: 7,
        reserve: 56,
        reloadTime: 1400,
        range: 45,
        accuracy: 88,
        recoil: 1.8,
        price: 500,
        description: "A powerful handgun with heavy recoil."
    },

    glock: {
        id: "glock",
        name: "Glock 18",
        type: "Pistol",
        damage: 22,
        fireRate: 110,
        magazine: 17,
        reserve: 102,
        reloadTime: 1200,
        range: 35,
        accuracy: 82,
        recoil: 0.9,
        price: 800,
        description: "A fast-firing automatic pistol."
    },

    mp40: {
        id: "mp40",
        name: "MP40",
        type: "SMG",
        damage: 24,
        fireRate: 85,
        magazine: 20,
        reserve: 120,
        reloadTime: 1600,
        range: 35,
        accuracy: 78,
        recoil: 1.4,
        price: 1500,
        description: "Extremely fast firing close-range SMG."
    },

    ump: {
        id: "ump",
        name: "UMP",
        type: "SMG",
        damage: 27,
        fireRate: 105,
        magazine: 30,
        reserve: 150,
        reloadTime: 1700,
        range: 55,
        accuracy: 86,
        recoil: 1.1,
        price: 1800,
        description: "A balanced submachine gun."
    },

    ak47: {
        id: "ak47",
        name: "AK-47",
        type: "Assault Rifle",
        damage: 33,
        fireRate: 110,
        magazine: 30,
        reserve: 180,
        reloadTime: 2100,
        range: 100,
        accuracy: 82,
        recoil: 2.2,
        price: 2500,
        description: "A powerful assault rifle."
    },

    m4a1: {
        id: "m4a1",
        name: "M4A1",
        type: "Assault Rifle",
        damage: 29,
        fireRate: 95,
        magazine: 30,
        reserve: 180,
        reloadTime: 1900,
        range: 110,
        accuracy: 91,
        recoil: 1.3,
        price: 2800,
        description: "A reliable and accurate assault rifle."
    },

    scar: {
        id: "scar",
        name: "SCAR",
        type: "Assault Rifle",
        damage: 31,
        fireRate: 100,
        magazine: 30,
        reserve: 180,
        reloadTime: 1900,
        range: 105,
        accuracy: 89,
        recoil: 1.5,
        price: 3000,
        description: "A versatile assault rifle."
    },

    awm: {
        id: "awm",
        name: "AWM",
        type: "Sniper",
        damage: 120,
        fireRate: 1400,
        magazine: 5,
        reserve: 25,
        reloadTime: 2600,
        range: 300,
        accuracy: 99,
        recoil: 4.5,
        price: 5000,
        description: "A high-damage long-range sniper rifle."
    },

    m82b: {
        id: "m82b",
        name: "M82B",
        type: "Sniper",
        damage: 105,
        fireRate: 1100,
        magazine: 8,
        reserve: 32,
        reloadTime: 2800,
        range: 280,
        accuracy: 98,
        recoil: 3.8,
        price: 5500,
        description: "A powerful anti-material sniper rifle."
    },

    m1014: {
        id: "m1014",
        name: "M1014",
        type: "Shotgun",
        damage: 15,
        pellets: 8,
        fireRate: 650,
        magazine: 6,
        reserve: 36,
        reloadTime: 2200,
        range: 20,
        accuracy: 65,
        recoil: 3.2,
        price: 2200,
        description: "A devastating close-range shotgun."
    },

    spas12: {
        id: "spas12",
        name: "SPAS12",
        type: "Shotgun",
        damage: 18,
        pellets: 8,
        fireRate: 800,
        magazine: 6,
        reserve: 36,
        reloadTime: 2400,
        range: 22,
        accuracy: 70,
        recoil: 3.8,
        price: 2600,
        description: "A heavy-hitting combat shotgun."
    }
};


/* =========================================================
   STORAGE
   ========================================================= */

const STORAGE_KEY = "k_battle_royale_weapons";

function loadWeaponData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : null;
    } catch {
        return null;
    }
}

function saveWeaponData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        console.warn("Weapon data could not be saved:", error);
    }
}


/* =========================================================
   WEAPON SYSTEM
   ========================================================= */

export class WeaponSystem {

    constructor(options = {}) {

        this.onFire = options.onFire || (() => {});
        this.onReload = options.onReload || (() => {});
        this.onSwitch = options.onSwitch || (() => {});
        this.onPurchase = options.onPurchase || (() => {});
        this.onAmmoChange = options.onAmmoChange || (() => {});

        this.coins = options.coins ?? 5000;

        this.ownedWeapons = new Set(["fists", "pistol", "glock", "m4a1"]);

        this.ammo = {};

        this.currentWeapon = "pistol";

        this.lastFireTime = 0;
        this.isReloading = false;
        this.reloadTimer = null;

        this.initialize();

    }


    initialize() {

        const saved = loadWeaponData();

        if (saved) {

            this.coins = Number.isFinite(saved.coins)
                ? saved.coins
                : this.coins;

            if (Array.isArray(saved.ownedWeapons)) {
                this.ownedWeapons = new Set(
                    saved.ownedWeapons.filter(id => WEAPONS[id])
                );
            }

            if (saved.ammo && typeof saved.ammo === "object") {
                for (const id of this.ownedWeapons) {
                    const weapon = WEAPONS[id];
                    const amount = saved.ammo[id];

                    if (
                        weapon.magazine !== Infinity &&
                        amount &&
                        Number.isFinite(amount.magazine) &&
                        Number.isFinite(amount.reserve)
                    ) {
                        this.ammo[id] = {
                            magazine: Math.max(
                                0,
                                Math.min(weapon.magazine, amount.magazine)
                            ),
                            reserve: Math.max(0, amount.reserve)
                        };
                    }
                }
            }

            if (
                saved.currentWeapon &&
                this.ownedWeapons.has(saved.currentWeapon)
            ) {
                this.currentWeapon = saved.currentWeapon;
            }
        }

        for (const id of this.ownedWeapons) {
            this.initializeAmmo(id);
        }

        this.save();

    }


    initializeAmmo(id) {

        const weapon = WEAPONS[id];

        if (!weapon || weapon.magazine === Infinity) return;

        if (!this.ammo[id]) {
            this.ammo[id] = {
                magazine: weapon.magazine,
                reserve: weapon.reserve
            };
        }

    }


    save() {

        saveWeaponData({
            coins: this.coins,
            ownedWeapons: [...this.ownedWeapons],
            currentWeapon: this.currentWeapon,
            ammo: this.ammo
        });

    }


    getWeapon(id = this.currentWeapon) {
        return WEAPONS[id] || null;
    }


    getAmmo(id = this.currentWeapon) {

        const weapon = WEAPONS[id];

        if (!weapon) return null;

        if (weapon.magazine === Infinity) {
            return {
                magazine: Infinity,
                reserve: Infinity
            };
        }

        this.initializeAmmo(id);

        return { ...this.ammo[id] };

    }


    getCurrentWeaponInfo() {

        const weapon = this.getWeapon();

        if (!weapon) return null;

        return {
            ...weapon,
            ammo: this.getAmmo()
        };

    }


    /* =========================================
       BUY WEAPON
       ========================================= */

    purchase(id) {

        const weapon = WEAPONS[id];

        if (!weapon) {
            return { success: false, reason: "Weapon not found." };
        }

        if (this.ownedWeapons.has(id)) {
            return { success: false, reason: "Already owned." };
        }

        if (this.coins < weapon.price) {
            return { success: false, reason: "Not enough coins." };
        }

        this.coins -= weapon.price;

        this.ownedWeapons.add(id);

        this.initializeAmmo(id);

        this.save();

        this.onPurchase({
            weapon,
            coins: this.coins
        });

        return {
            success: true,
            weapon,
            coins: this.coins
        };

    }


    /* =========================================
       SWITCH WEAPON
       ========================================= */

    switchWeapon(id) {

        if (!WEAPONS[id]) return false;

        if (!this.ownedWeapons.has(id)) return false;

        if (this.isReloading) {
            this.cancelReload();
        }

        this.currentWeapon = id;

        this.lastFireTime = 0;

        this.save();

        this.onSwitch(this.getCurrentWeaponInfo());

        return true;

    }


    /* =========================================
       FIRE WEAPON
       ========================================= */

    fire(options = {}) {

        const now = performance.now();

        const weapon = this.getWeapon();

        if (!weapon) return { success: false };

        if (this.isReloading) {
            return { success: false, reason: "Reloading." };
        }

        if (now - this.lastFireTime < weapon.fireRate) {
            return { success: false, reason: "Fire rate limited." };
        }

        const ammo = this.getAmmo();

        if (ammo.magazine !== Infinity && ammo.magazine <= 0) {
            return {
                success: false,
                reason: "Empty magazine.",
                needsReload: true
            };
        }

        this.lastFireTime = now;

        if (ammo.magazine !== Infinity) {
            this.ammo[this.currentWeapon].magazine--;
        }

        const result = {
            success: true,
            weapon,
            weaponId: this.currentWeapon,
            damage: weapon.damage,
            pellets: weapon.pellets || 1,
            totalPotentialDamage:
                weapon.damage * (weapon.pellets || 1),
            recoil: weapon.recoil,
            range: weapon.range,
            accuracy: weapon.accuracy,
            ammo: this.getAmmo(),
            origin: options.origin || null,
            direction: options.direction || null,
            timestamp: now
        };

        this.save();

        this.onFire(result);
        this.onAmmoChange(result.ammo);

        return result;

    }


    /* =========================================
       RELOAD
       ========================================= */

    reload() {

        const weapon = this.getWeapon();

        if (!weapon || weapon.magazine === Infinity) {
            return false;
        }

        if (this.isReloading) return false;

        const ammo = this.getAmmo();

        if (ammo.magazine >= weapon.magazine) return false;

        if (ammo.reserve <= 0) return false;

        this.isReloading = true;

        this.onReload({
            status: "started",
            weapon,
            duration: weapon.reloadTime
        });

        this.reloadTimer = setTimeout(() => {

            const current = this.ammo[this.currentWeapon];

            const required = weapon.magazine - current.magazine;

            const transferred = Math.min(
                required,
                current.reserve
            );

            current.magazine += transferred;
            current.reserve -= transferred;

            this.isReloading = false;
            this.reloadTimer = null;

            this.save();

            this.onReload({
                status: "completed",
                weapon,
                ammo: this.getAmmo()
            });

            this.onAmmoChange(this.getAmmo());

        }, weapon.reloadTime);

        return true;

    }


    cancelReload() {

        if (!this.isReloading) return;

        clearTimeout(this.reloadTimer);

        this.reloadTimer = null;
        this.isReloading = false;

        this.onReload({
            status: "cancelled",
            weapon: this.getWeapon()
        });

    }


    /* =========================================
       ADD AMMO
       ========================================= */

    addAmmo(id, amount) {

        const weapon = WEAPONS[id];

        if (!weapon || weapon.magazine === Infinity) return false;

        if (!Number.isFinite(amount) || amount <= 0) return false;

        this.initializeAmmo(id);

        this.ammo[id].reserve += Math.floor(amount);

        this.save();

        return true;

    }


    /* =========================================
       COINS
       ========================================= */

    addCoins(amount) {

        if (!Number.isFinite(amount) || amount <= 0) return;

        this.coins += Math.floor(amount);

        this.save();

    }


    spendCoins(amount) {

        if (!Number.isFinite(amount) || amount <= 0) return false;

        if (this.coins < amount) return false;

        this.coins -= amount;

        this.save();

        return true;

    }


    /* =========================================
       INSPECTION
       ========================================= */

    inspect(id = this.currentWeapon) {

        const weapon = WEAPONS[id];

        if (!weapon) return null;

        return {
            ...weapon,
            owned: this.ownedWeapons.has(id),
            ammo: this.getAmmo(id),
            coins: this.coins
        };

    }


    /* =========================================
       RESET
       ========================================= */

    reset() {

        this.cancelReload();

        this.ownedWeapons = new Set([
            "fists",
            "pistol",
            "glock",
            "m4a1"
        ]);

        this.ammo = {};

        this.currentWeapon = "pistol";

        this.coins = 5000;

        this.lastFireTime = 0;

        for (const id of this.ownedWeapons) {
            this.initializeAmmo(id);
        }

        this.save();

    }

}


/* =========================================================
   WEAPON MODEL GENERATOR
   Basic procedural 3D weapon models.
   Detailed realistic models will use separate assets.
   ========================================================= */

export function createWeaponModel(THREE, weaponId) {

    if (!THREE) {
        throw new Error("Three.js instance required.");
    }

    const weapon = WEAPONS[weaponId];

    if (!weapon) {
        throw new Error("Unknown weapon: " + weaponId);
    }

    const group = new THREE.Group();

    const metal = new THREE.MeshStandardMaterial({
        color: 0x25282d,
        metalness: 0.85,
        roughness: 0.3
    });

    const darkMetal = new THREE.MeshStandardMaterial({
        color: 0x111318,
        metalness: 0.7,
        roughness: 0.5
    });

    const grip = new THREE.MeshStandardMaterial({
        color: 0x302a25,
        roughness: 0.95
    });

    function part(geometry, material, x, y, z) {

        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.set(x, y, z);

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        group.add(mesh);

        return mesh;

    }


    // Main weapon body
    part(
        new THREE.BoxGeometry(0.16, 0.18, 0.65),
        metal,
        0,
        0,
        0
    );


    // Barrel
    part(
        new THREE.CylinderGeometry(0.035, 0.035, 0.48, 12),
        darkMetal,
        0,
        0.025,
        -0.52
    ).rotation.x = Math.PI / 2;


    // Grip
    part(
        new THREE.BoxGeometry(0.13, 0.3, 0.17),
        grip,
        0,
        -0.2,
        0.15
    ).rotation.x = -0.2;


    // Upper receiver
    part(
        new THREE.BoxGeometry(0.19, 0.06, 0.48),
        darkMetal,
        0,
        0.12,
        -0.02
    );


    // Magazine for non-melee weapons
    if (weapon.type !== "Melee") {

        part(
            new THREE.BoxGeometry(0.11, 0.23, 0.17),
            darkMetal,
            0,
            -0.17,
            -0.08
        );

    }


    // Weapon-specific visual additions
    if (weapon.type === "Sniper") {

        // Scope
        part(
            new THREE.CylinderGeometry(0.07, 0.07, 0.32, 16),
            darkMetal,
            0,
            0.22,
            -0.05
        ).rotation.x = Math.PI / 2;

    }

    if (weapon.type === "Shotgun") {

        // Extended barrel
        part(
            new THREE.CylinderGeometry(0.045, 0.045, 0.7, 12),
            metal,
            0.08,
            0,
            -0.55
        ).rotation.x = Math.PI / 2;

    }


    group.userData.weaponId = weaponId;

    group.userData.weaponName = weapon.name;

    return group;

}
