
export const DATABASE_NAME = "taskora.db";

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

    ALTER TABLE sync_queue
    ADD COLUMN entity_table_tmp TEXT DEFAULT NULL CHECK (entity_table_tmp IN ('FOLDER', 'TASK', 'SETTING'));
    
    UPDATE sync_queue
    SET entity_table_tmp = entity_table;
    
    ALTER TABLE sync_queue
    DROP COLUMN entity_table;
    
    ALTER TABLE sync_queue
    RENAME COLUMN entity_table_tmp TO entity_table;
`;