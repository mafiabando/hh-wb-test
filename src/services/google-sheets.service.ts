import { GoogleAuth } from "google-auth-library";
import { sheets_v4, google } from "googleapis";
import knex from "#postgres/knex.js";

/**
 * Сервис для работы с Google Sheets
 */
export class GoogleSheetsService {
    private auth: GoogleAuth;
    private sheets: sheets_v4.Sheets;

    constructor() {
        // Инициализация аутентификации
        this.auth = new GoogleAuth({
            keyFile: process.env.GOOGLE_CREDENTIALS_PATH,
            scopes: ["https://www.googleapis.com/auth/spreadsheets"]
        });

        this.sheets = google.sheets({ version: "v4", auth: this.auth });
    }

    /**
     * Обновляет данные в Google Sheets
     */
    async updateTariffsInSheet(spreadsheetId: string, date: string): Promise<void> {
        try {
            console.log(`Обновляем данные в Google Sheets ${spreadsheetId} для даты ${date}`);

            // Получаем тарифы из БД, отсортированные по коэффициенту хранения
            const tariffs = await knex("wb_tariffs")
                .where("date", date)
                .orderBy("box_storage_coeff_expr", "asc")
                .select("*");

            if (tariffs.length === 0) {
                console.log(`Нет данных о тарифах для даты ${date}`);
                return;
            }

            // Название листа для тарифов
            const sheetName = "stocks_coefs";

            // Заголовки таблицы
            const headers = [
                "Дата",
                "Склад",
                "Регион",
                "Доставка база",
                "Доставка коэфф",
                "Доставка литр",
                "MP доставка база",
                "MP доставка коэфф",
                "MP доставка литр",
                "Хранение база",
                "Хранение коэфф",
                "Хранение литр"
            ];

            // Преобразуем данные в формат для Google Sheets
            const values = [
                headers,
                ...tariffs.map(tariff => [
                    tariff.date,
                    tariff.warehouse_name,
                    tariff.geo_name,
                    tariff.box_delivery_base,
                    tariff.box_delivery_coeff_expr,
                    tariff.box_delivery_liter,
                    tariff.box_delivery_marketplace_base,
                    tariff.box_delivery_marketplace_coeff_expr,
                    tariff.box_delivery_marketplace_liter,
                    tariff.box_storage_base,
                    tariff.box_storage_coeff_expr,
                    tariff.box_storage_liter
                ])
            ];

            // Проверяем существование листа
            await this.ensureSheetExists(spreadsheetId, sheetName);

            // Очищаем лист перед записью новых данных
            await this.clearSheet(spreadsheetId, sheetName);

            // Записываем новые данные
            await this.sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `${sheetName}!A1`,
                valueInputOption: "RAW",
                requestBody: {
                    values
                }
            });

            console.log(`Данные успешно обновлены в Google Sheets. Записано строк: ${tariffs.length}`);

        } catch (error) {
            console.error(`Ошибка при обновлении Google Sheets ${spreadsheetId}:`, error);
            throw error;
        }
    }

    /**
     * Проверяет существование листа и создает его при необходимости
     */
    private async ensureSheetExists(spreadsheetId: string, sheetName: string): Promise<void> {
        try {
            const spreadsheet = await this.sheets.spreadsheets.get({
                spreadsheetId
            });

            const sheetExists = spreadsheet.data.sheets?.some(
                sheet => sheet.properties?.title === sheetName
            );

            if (!sheetExists) {
                console.log(`Создаем лист "${sheetName}" в таблице ${spreadsheetId}`);
                
                await this.sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    requestBody: {
                        requests: [{
                            addSheet: {
                                properties: {
                                    title: sheetName
                                }
                            }
                        }]
                    }
                });
            }
        } catch (error) {
            console.error(`Ошибка при проверке/создании листа ${sheetName}:`, error);
            throw error;
        }
    }

    /**
     * Очищает данные на листе
     */
    private async clearSheet(spreadsheetId: string, sheetName: string): Promise<void> {
        try {
            await this.sheets.spreadsheets.values.clear({
                spreadsheetId,
                range: `${sheetName}!A1:Z1000`
            });
        } catch (error) {
            console.error(`Ошибка при очистке листа ${sheetName}:`, error);
            throw error;
        }
    }

    /**
     * Обновляет все зарегистрированные Google Sheets
     */
    async updateAllSheets(date: string): Promise<void> {
        try {
            // Получаем список всех зарегистрированных таблиц
            const spreadsheets = await knex("spreadsheets").select("spreadsheet_id");

            if (spreadsheets.length === 0) {
                console.log("Нет зарегистрированных Google Sheets для обновления");
                return;
            }

            console.log(`Обновляем ${spreadsheets.length} Google Sheets`);

            // Обновляем каждую таблицу
            for (const { spreadsheet_id } of spreadsheets) {
                try {
                    await this.updateTariffsInSheet(spreadsheet_id, date);
                } catch (error) {
                    console.error(`Ошибка при обновлении таблицы ${spreadsheet_id}:`, error);
                    // Продолжаем обновление других таблиц, даже если одна упала
                }
            }

            console.log("Обновление всех Google Sheets завершено");

        } catch (error) {
            console.error("Ошибка при обновлении всех Google Sheets:", error);
            throw error;
        }
    }
}