import knex from "#postgres/knex.js";
import { Command } from "commander";
import { GoogleSheetsService } from "#services/google-sheets.service.js";
import env from "#config/env/env.js";

const program = new Command();

program
    .name('sheets-manager')
    .description('Управление Google Sheets для тарифов WB')
    .version('1.0.0');

// Команда для добавления новой таблицы
program
    .command('add')
    .description('Добавить новую Google Sheets таблицу')
    .argument('<spreadsheet-id>', 'ID Google Sheets таблицы')
    .action(async (spreadsheetId) => {
        try {
            console.log(`Добавление таблицы: ${spreadsheetId}`);
            
            // Проверяем, не существует ли уже такая таблица
            const existing = await knex("spreadsheets")
                .where("spreadsheet_id", spreadsheetId)
                .first();
            
            if (existing) {
                console.log("❌ Таблица уже существует в базе данных");
                process.exit(1);
            }
            
            // Добавляем таблицу
            await knex("spreadsheets").insert({
                spreadsheet_id: spreadsheetId
            });
            
            console.log("✅ Таблица успешно добавлена");
            
        } catch (error) {
            console.error("❌ Ошибка при добавлении таблицы:", error);
            process.exit(1);
        } finally {
            await knex.destroy();
        }
    });

// Команда для удаления таблицы
program
    .command('remove')
    .description('Удалить Google Sheets таблицу')
    .argument('<spreadsheet-id>', 'ID Google Sheets таблицы')
    .action(async (spreadsheetId) => {
        try {
            console.log(`Удаление таблицы: ${spreadsheetId}`);
            
            const result = await knex("spreadsheets")
                .where("spreadsheet_id", spreadsheetId)
                .del();
            
            if (result === 0) {
                console.log("❌ Таблица не найдена в базе данных");
                process.exit(1);
            }
            
            console.log("✅ Таблица успешно удалена");
            
        } catch (error) {
            console.error("❌ Ошибка при удалении таблицы:", error);
            process.exit(1);
        } finally {
            await knex.destroy();
        }
    });

// Команда для просмотра всех таблиц
program
    .command('list')
    .description('Показать все зарегистрированные Google Sheets таблицы')
    .action(async () => {
        try {
            const spreadsheets = await knex("spreadsheets").select("*");
            
            if (spreadsheets.length === 0) {
                console.log("📝 Нет зарегистрированных Google Sheets таблиц");
            } else {
                console.log(`📋 Зарегистрированные Google Sheets таблицы (${spreadsheets.length}):`);
                spreadsheets.forEach((sheet, index) => {
                    console.log(`${index + 1}. ${sheet.spreadsheet_id}`);
                });
            }
            
        } catch (error) {
            console.error("❌ Ошибка при получении списка таблиц:", error);
            process.exit(1);
        } finally {
            await knex.destroy();
        }
    });

// Команда для обновления всех таблиц
program
    .command('update')
    .description('Обновить все Google Sheets таблицы актуальными данными')
    .option('-d, --date <date>', 'Дата в формате YYYY-MM-DD (по умолчанию сегодня)')
    .action(async (options) => {
        try {
            const date = options.date || new Date().toISOString().split('T')[0];
            console.log(`Обновление всех таблиц данными за ${date}`);
            
            const sheetsService = new GoogleSheetsService();
            await sheetsService.updateAllSheets(date);
            
            console.log("✅ Все таблицы успешно обновлены");
            
        } catch (error) {
            console.error("❌ Ошибка при обновлении таблиц:", error);
            process.exit(1);
        } finally {
            await knex.destroy();
        }
    });

program.parse();