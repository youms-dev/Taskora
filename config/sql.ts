import { openDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

export const DATABASE_NAME = "taskora.db";

/**
 * Version du schéma persistée dans `PRAGMA user_version`.
 *
 * ⚠️ À INCRÉMENTER à chaque modification du schéma de référence (`INIT_DATABASE`) :
 * c'est ce qui déclenche la réconciliation sur les bases déjà installées.
 */
export const DATABASE_VERSION = 1;

const drop = `
    DROP TABLE IF EXISTS session;
    DROP TABLE IF EXISTS task;
    DROP TABLE IF EXISTS folder;
    DROP TABLE IF EXISTS user;
    DROP TABLE IF EXISTS setting;
    DROP TABLE IF EXISTS sync_queue;
`;

export const SQL_HEADER = `
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
`;

// ${drop}
export const INIT_DATABASE = `
    
    ${SQL_HEADER}

    CREATE TABLE IF NOT EXISTS setting (
        id_setting TEXT PRIMARY KEY NOT NULL,
        language TEXT DEFAULT NULL CHECK (language IN ('fr', 'en')),
        confirm_before_delete BOOLEAN DEFAULT 1,
        notification_sound TEXT DEFAULT '{
            "name": "Sound 2",
            "fileName": "sound02.wav"
        }',
        _2FA BOOLEAN DEFAULT 1,
        auto_sync BOOLEAN DEFAULT 1,
        created_at TIMESTAMP DEFAULT (datetime('now', 'localtime')),
        updated_at TIMESTAMP DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS user (
        id_user TEXT NOT NULL PRIMARY KEY,
        id_setting TEXT NOT NULL,
        name TEXT DEFAULT NULL,
        email TEXT UNIQUE NOT NULL,
        photo TEXT DEFAULT NULL,
        provider TEXT DEFAULT NULL CHECK (provider IN ('GOOGLE')),
        created_at TIMESTAMP DEFAULT ((datetime('now', 'localtime'))),
        updated_at TIMESTAMP DEFAULT ((datetime('now', 'localtime'))),

        FOREIGN KEY (id_setting) REFERENCES setting(id_setting) ON DELETE CASCADE
    );
    
    CREATE TABLE if NOT EXISTS folder (
        id_folder TEXT PRIMARY KEY NOT NULL,
        id_user TEXT NOT NULL,
        title TEXT,
        created_at TIMESTAMP DEFAULT (datetime('now', 'localtime')),
        updated_at TIMESTAMP DEFAULT (datetime('now', 'localtime')),

        FOREIGN KEY (id_user) REFERENCES user(id_user) ON DELETE CASCADE
    ); 
    
    CREATE INDEX IF NOT EXISTS folder_title_index ON folder(title);
    
    CREATE TABLE if NOT EXISTS task (
        id_task TEXT PRIMARY KEY NOT NULL,
        id_folder TEXT DEFAULT NULL,
        id_user TEXT DEFAULT NULL,
        title TEXT DEFAULT NULL,
        content TEXT DEFAULT NULL,
        icon TEXT NULL,
        done BOOLEAN DEFAULT NULL,
        archived BOOLEAN DEFAULT 0,
        start_at INTEGER NOT NULL,
        end_at TIMESTAMP DEFAULT NULL,
        type TEXT NOT NULL CHECK (type IN ('event', 'task')),
        remind_before INTEGER DEFAULT NULL,
        pinned BOOLEAN DEFAULT 0,
        notification_id TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT (datetime('now', 'localtime')),
        updated_at TIMESTAMP DEFAULT (datetime('now', 'localtime')),
        
        FOREIGN KEY (id_folder) REFERENCES folder(id_folder) ON DELETE SET NULL,
        FOREIGN KEY (id_user) REFERENCES user(id_user) ON DELETE CASCADE
    );
        
    CREATE INDEX IF NOT EXISTS task_id_folder_id_index ON task(id_task, id_folder);
    CREATE INDEX IF NOT EXISTS task_title_index ON task(title);
    CREATE INDEX IF NOT EXISTS task_start_at_index ON task(start_at);
    
    CREATE TABLE IF NOT EXISTS session (
        id_session TEXT NOT NULL PRIMARY KEY,
        id_user TEXT NOT NULL,
        id_device TEXT NOT NULL,
        device_name TEXT NOT NULL,
        device_type TEXT NOT NULL CHECK (device_type IN ('ANDROID', 'IOS')),
        device_brand TEXT NOT NULL,
        device_model TEXT NOT NULL,
        sync_cursor INTEGER NOT NULL DEFAULT 0,
        last_connection TIMESTAMP DEFAULT ((datetime('now', 'localtime'))),
        created_at TIMESTAMP DEFAULT ((datetime('now', 'localtime'))),

        FOREIGN KEY (id_user) REFERENCES user(id_user) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT NOT NULL PRIMARY KEY,
        id_user TEXT NOT NULL,
        id_entity TEXT NOT NULL,
        entity_table TEXT NOT NULL CHECK (entity_table IN ('FOLDER', 'TASK')),
        action TEXT NOT NULL CHECK (action IN ('INSERT', 'DELETE')),
        created_at TIMESTAMP DEFAULT ((datetime('now', 'localtime'))),

        FOREIGN KEY (id_user) REFERENCES user(id_user) ON DELETE CASCADE
    );
`;

type TableColumn = {
    name: string;
    type: string;
    notnull: boolean;
    primaryKey: boolean;
    default: string | null;
};

/** Colonnes de chaque table, telles que déclarées par le schéma de référence. */
async function readColumns(db: SQLiteDatabase): Promise<Map<string, TableColumn[]>> {
    const tables = await db.getAllAsync<{ name: string; }>(`
        SELECT name 
        FROM sqlite_master 
        WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
    `);

    const columns = new Map<string, TableColumn[]>();

    for (const { name } of tables) {
        const info = await db.getAllAsync<{
            name: string;
            type: string;
            notnull: number;
            pk: number;
            dflt_value: string | null;
        }>(`PRAGMA table_info("${name}")`);

        columns.set(name, info.map((column) => ({
            name: column.name,
            type: column.type,
            notnull: column.notnull === 1,
            primaryKey: column.pk > 0,
            default: column.dflt_value,
        })));
    }

    return columns;
}

/**
 * SQLite n'accepte qu'une valeur **littérale** comme `DEFAULT` dans un
 * `ALTER TABLE ADD COLUMN`. Les expressions (`datetime('now', ...)`,
 * `CURRENT_TIMESTAMP`, ...) sont donc refusées, tout comme les `DEFAULT`
 * non constants qu'elles produisent.
 */
const LITERAL_DEFAULT = /^(?:null|true|false|[+-]?\d+(?:\.\d+)?|'(?:[^']|'')*'|"(?:[^"]|"")*"|x'[0-9a-f]*')$/i;

function constantDefault(value: string | null): string | null {
    if (value == null) return null;

    const trimmed = value.trim();

    return LITERAL_DEFAULT.test(trimmed) ? trimmed : null;
}

function addColumnStatement(table: string, column: TableColumn): string | null {
    // Une colonne PRIMARY KEY ne peut pas être ajoutée à une table existante.
    if (column.primaryKey) return null;

    const defaultValue = constantDefault(column.default);
    const parts = [`"${column.name}"`, column.type || "TEXT"];

    // `NOT NULL` n'est accepté qu'avec une valeur par défaut constante.
    if (column.notnull && defaultValue != null) parts.push("NOT NULL");
    if (defaultValue != null) parts.push(`DEFAULT ${defaultValue}`);

    return `ALTER TABLE "${table}" ADD COLUMN ${parts.join(" ")}`;
}

/**
 * Aligne le schéma persisté sur le schéma de référence (`INIT_DATABASE`).
 *
 * Une mise à jour OTA remplace le bundle JS mais conserve `taskora.db` : sans
 * cette réconciliation, toute colonne ajoutée côté code resterait absente de la
 * base installée et les requêtes échoueraient (silencieusement, la couche données
 * avalant ses erreurs).
 */
export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
    const version = Number((await db.getFirstAsync<{ user_version: number; }>("PRAGMA user_version"))?.user_version ?? 0);

    // Création des tables/index manquants sur toutes les bases.
    await db.execAsync(INIT_DATABASE);

    if (version === DATABASE_VERSION) return;

    // Le schéma de référence est appliqué sur une base mémoire, puis comparé à la
    // base persistée : aucune duplication du schéma n'est nécessaire.
    const reference = await openDatabaseAsync(":memory:");

    try {
        await reference.execAsync(INIT_DATABASE);

        const expected = await readColumns(reference);
        const current = await readColumns(db);

        for (const [table, columns] of expected) {
            const existing = new Set((current.get(table) ?? []).map((column) => column.name));

            for (const column of columns) {
                if (existing.has(column.name)) continue;

                const statement = addColumnStatement(table, column);

                if (!statement) {
                    console.error(`[migration] colonne "${table}.${column.name}" absente et non ajoutable automatiquement.`);
                    continue;
                }

                console.log(`[migration] ajout de la colonne "${table}.${column.name}"`);
                await db.execAsync(statement);
            }
        }
    }
    finally {
        await reference.closeAsync();
    }

    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}