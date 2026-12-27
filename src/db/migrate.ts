import 'dotenv/config';
import type { RowDataPacket } from 'mysql2';
import { getPool } from './index';

async function runMigration() {
  const pool = getPool();
  console.log('🛠️  Aplicando migración segura en TiDB Cloud (kokoro_love)...');

  // 1. Create media_assets table if not exists
  await pool.query(`
    CREATE TABLE IF NOT EXISTS media_assets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(180) NOT NULL,
      folder VARCHAR(64) NOT NULL DEFAULT 'productos',
      storage_provider VARCHAR(32) NOT NULL DEFAULT 'tidb',
      url VARCHAR(600) NOT NULL,
      mime_type VARCHAR(80) NOT NULL DEFAULT 'image/jpeg',
      file_size INT NOT NULL DEFAULT 0,
      width INT NULL,
      height INT NULL,
      data_base64 MEDIUMTEXT NULL,
      alt_text VARCHAR(220) NULL,
      uploaded_by_user_id INT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX media_assets_folder_idx (folder),
      INDEX media_assets_created_idx (created_at),
      CONSTRAINT media_assets_user_fk FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);
  console.log('✅ Tabla media_assets verificada.');

  // 2. Add cost_price column to products if missing
  const [cols] = await pool.query<RowDataPacket[]>(`SHOW COLUMNS FROM products LIKE 'cost_price'`);
  if (Array.isArray(cols) && cols.length === 0) {
    await pool.query(`ALTER TABLE products ADD COLUMN cost_price DECIMAL(10, 2) NULL AFTER compare_at_price`);
    console.log('✅ Columna products.cost_price agregada.');
  } else {
    console.log('ℹ️ Columna products.cost_price ya existe.');
  }

  // 3. Ensure image/value columns support large assets cleanly
  await pool.query(`ALTER TABLE categories MODIFY COLUMN image_url VARCHAR(600) NULL`);
  await pool.query(`ALTER TABLE products MODIFY COLUMN image_url MEDIUMTEXT NOT NULL`);
  await pool.query(`ALTER TABLE product_images MODIFY COLUMN image_url MEDIUMTEXT NOT NULL`);
  await pool.query(`ALTER TABLE order_items MODIFY COLUMN product_image MEDIUMTEXT NULL`);
  await pool.query(`ALTER TABLE settings MODIFY COLUMN setting_value MEDIUMTEXT NOT NULL`);
  console.log('✅ Columnas de imágenes y configuración ampliadas de forma segura.');

  console.log('🎉 Migración de base de datos TiDB completada sin pérdida de datos.');
}

runMigration()
  .catch((err) => {
    console.error('❌ Error en migración:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // ignore
    }
  });
