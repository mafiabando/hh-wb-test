import knex from "#postgres/knex.js";

console.log("🔍 Проверка подключения к базе данных...");

try {
    // Проверка подключения
    await knex.raw('SELECT 1+1 as result');
    console.log("✅ Подключение к PostgreSQL установлено");

    // Проверка таблиц
    const tables = await knex.raw(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
    `);
    
    console.log(`📊 Найдено таблиц: ${tables.rows.length}`);
    tables.rows.forEach((row: { table_name: string }) => {
        console.log(`  - ${row.table_name}`);
    });

    // Проверка миграций
    const migrations = await knex.migrate.list();
    console.log(`📋 Статус миграций:`);
    console.log(`  - Выполнено: ${migrations[0].length}`);
    console.log(`  - Ожидает: ${migrations[1].length}`);

} catch (error) {
    console.error("❌ Ошибка подключения к базе данных:", error);
    process.exit(1);
} finally {
    await knex.destroy();
    console.log("🔚 Подключение закрыто");
}