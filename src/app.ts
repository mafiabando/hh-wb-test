import knex, { migrate, seed } from "#postgres/knex.js";
import { TaskScheduler } from "#services/scheduler.service.js";
import env from "#config/env/env.js";

console.log("🚀 Запуск приложения для сбора тарифов Wildberries...");

// Запуск миграций и сидов
try {
    console.log("📊 Применение миграций базы данных...");
    await migrate.latest();
    
    console.log("🌱 Запуск сидов...");
    await seed.run();
    
    console.log("✅ База данных инициализирована");
} catch (error) {
    console.error("❌ Ошибка при инициализации базы данных:", error);
    process.exit(1);
}

// Проверка конфигурации
if (!env.WB_API_TOKEN || env.WB_API_TOKEN === "your_wb_api_token_here") {
    console.warn("⚠️  WB API токен не настроен. Установите WB_API_TOKEN в .env файле");
}

if (!env.GOOGLE_CREDENTIALS_PATH || env.GOOGLE_CREDENTIALS_PATH === "./google-credentials.json") {
    console.warn("⚠️  Google Credentials не настроены. Установите GOOGLE_CREDENTIALS_PATH в .env файле");
}

// Запуск планировщика задач
try {
    console.log("⏰ Инициализация планировщика задач...");
    const scheduler = new TaskScheduler(env.WB_API_TOKEN);
    
    // Выполняем разовое обновление при запуске (если токен настроен)
    if (env.WB_API_TOKEN && env.WB_API_TOKEN !== "your_wb_api_token_here") {
        console.log("🔄 Выполнение первоначального обновления тарифов...");
        try {
            await scheduler.runOnceUpdate();
            console.log("✅ Первоначальное обновление завершено");
        } catch (error) {
            console.error("⚠️  Ошибка при первоначальном обновлении:", error);
        }
    }
    
    // Запуск планировщика
    scheduler.start();
    
    console.log("✅ Приложение успешно запущено");
    console.log("🎯 Сервис работает и ожидает выполнения задач по расписанию");
    
    // Graceful shutdown
    process.on('SIGINT', () => {
        console.log("\\n🛑 Получен сигнал SIGINT, завершение работы...");
        scheduler.stop();
        knex.destroy();
        process.exit(0);
    });
    
    process.on('SIGTERM', () => {
        console.log("\\n🛑 Получен сигнал SIGTERM, завершение работы...");
        scheduler.stop();
        knex.destroy();
        process.exit(0);
    });
    
} catch (error) {
    console.error("❌ Ошибка при запуске планировщика:", error);
    process.exit(1);
}