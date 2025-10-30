import cron from "node-cron";
import { WildberriesTariffsService } from "./wildberries.service.js";
import { GoogleSheetsService } from "./google-sheets.service.js";

/**
 * Планировщик задач для обновления тарифов
 */
export class TaskScheduler {
    private wbService: WildberriesTariffsService;
    private sheetsService: GoogleSheetsService;

    constructor(wbApiToken: string) {
        this.wbService = new WildberriesTariffsService(wbApiToken);
        this.sheetsService = new GoogleSheetsService();
    }

    /**
     * Запускает планировщик задач
     */
    start(): void {
        console.log("Запуск планировщика задач...");

        // Ежечасное обновление тарифов с WB API (каждый час в 00 минут)
        cron.schedule("0 * * * *", async () => {
            console.log(`\\n=== Ежечасное обновление тарифов WB - ${new Date().toLocaleString()} ===`);
            
            try {
                const today = new Date().toISOString().split('T')[0];
                await this.wbService.updateTariffs(today);
                console.log("Ежечасное обновление тарифов WB завершено успешно");
            } catch (error) {
                console.error("Ошибка при ежечасном обновлении тарифов WB:", error);
            }
        }, {
            timezone: "Europe/Moscow"
        });

        // Ежедневное обновление Google Sheets (каждый день в 02:00)
        cron.schedule("0 2 * * *", async () => {
            console.log(`\\n=== Ежедневное обновление Google Sheets - ${new Date().toLocaleString()} ===`);
            
            try {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const dateStr = yesterday.toISOString().split('T')[0];
                
                await this.sheetsService.updateAllSheets(dateStr);
                console.log("Ежедневное обновление Google Sheets завершено успешно");
            } catch (error) {
                console.error("Ошибка при ежедневном обновлении Google Sheets:", error);
            }
        }, {
            timezone: "Europe/Moscow"
        });

        // Дополнительное обновление Google Sheets каждые 4 часа с актуальными данными
        cron.schedule("0 */4 * * *", async () => {
            console.log(`\\n=== Обновление Google Sheets текущими данными - ${new Date().toLocaleString()} ===`);
            
            try {
                const today = new Date().toISOString().split('T')[0];
                await this.sheetsService.updateAllSheets(today);
                console.log("Обновление Google Sheets текущими данными завершено успешно");
            } catch (error) {
                console.error("Ошибка при обновлении Google Sheets текущими данными:", error);
            }
        }, {
            timezone: "Europe/Moscow"
        });

        console.log("Планировщик задач запущен:");
        console.log("- Ежечасное обновление тарифов WB: каждый час в 00 минут");
        console.log("- Ежедневное обновление Google Sheets: каждый день в 02:00");
        console.log("- Дополнительное обновление Google Sheets: каждые 4 часа");
    }

    /**
     * Выполняет разовое обновление тарифов (для тестирования)
     */
    async runOnceUpdate(): Promise<void> {
        console.log("Выполняем разовое обновление тарифов...");
        
        try {
            const today = new Date().toISOString().split('T')[0];
            
            // Обновляем тарифы WB
            console.log("1. Обновление тарифов WB...");
            await this.wbService.updateTariffs(today);
            
            // Обновляем Google Sheets
            console.log("2. Обновление Google Sheets...");
            await this.sheetsService.updateAllSheets(today);
            
            console.log("Разовое обновление завершено успешно");
        } catch (error) {
            console.error("Ошибка при разовом обновлении:", error);
            throw error;
        }
    }

    /**
     * Останавливает все запланированные задачи
     */
    stop(): void {
        cron.getTasks().forEach(task => {
            task.stop();
        });
        console.log("Планировщик задач остановлен");
    }
}