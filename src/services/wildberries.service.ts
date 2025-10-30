import axios, { AxiosError } from "axios";
import knex from "#postgres/knex.js";

/**
 * Интерфейс для данных склада из API WB
 */
interface WBWarehouse {
    warehouseName: string;
    geoName: string;
    boxDeliveryBase: string;
    boxDeliveryCoeffExpr: string;
    boxDeliveryLiter: string;
    boxDeliveryMarketplaceBase: string;
    boxDeliveryMarketplaceCoeffExpr: string;
    boxDeliveryMarketplaceLiter: string;
    boxStorageBase: string;
    boxStorageCoeffExpr: string;
    boxStorageLiter: string;
}

/**
 * Интерфейс для ответа API WB
 */
interface WBTariffsResponse {
    response: {
        data: {
            dtNextBox: string;
            dtTillMax: string;
            warehouseList: WBWarehouse[];
        };
    };
}

/**
 * Сервис для работы с тарифами Wildberries
 */
export class WildberriesTariffsService {
    private readonly apiUrl = "https://common-api.wildberries.ru/api/v1/tariffs/box";
    private readonly apiToken: string;

    constructor(apiToken: string) {
        this.apiToken = apiToken;
    }

    /**
     * Получает актуальные тарифы с API WB
     */
    async fetchTariffs(date: string): Promise<WBWarehouse[]> {
        try {
            console.log(`Получаем тарифы WB для даты: ${date}`);
            
            const response = await axios.get<WBTariffsResponse>(this.apiUrl, {
                headers: {
                    "Authorization": this.apiToken,
                    "Content-Type": "application/json"
                },
                params: {
                    date: date
                },
                timeout: 30000
            });

            if (!response.data?.response?.data?.warehouseList) {
                throw new Error("Некорректный формат ответа API");
            }

            console.log(`Получено складов: ${response.data.response.data.warehouseList.length}`);
            return response.data.response.data.warehouseList;

        } catch (error) {
            if (error instanceof AxiosError) {
                if (error.response?.status === 401) {
                    throw new Error("Неверный API токен WB");
                } else if (error.response?.status === 400) {
                    throw new Error("Неверный формат даты");
                } else if (error.response?.status === 429) {
                    throw new Error("Превышен лимит запросов к API WB");
                }
                console.error("Ошибка HTTP запроса:", error.response?.status, error.response?.data);
                throw new Error(`HTTP ошибка: ${error.response?.status}`);
            }
            
            console.error("Ошибка при получении тарифов WB:", error);
            throw error;
        }
    }

    /**
     * Сохраняет или обновляет тарифы в базе данных
     */
    async saveTariffs(date: string, warehouses: WBWarehouse[]): Promise<void> {
        try {
            console.log(`Сохраняем тарифы для ${warehouses.length} складов на дату ${date}`);

            const formattedDate = new Date(date).toISOString().split('T')[0];

            for (const warehouse of warehouses) {
                // Преобразуем строковые значения в числа
                const tariffData = {
                    date: formattedDate,
                    warehouse_name: warehouse.warehouseName,
                    geo_name: warehouse.geoName,
                    box_delivery_base: parseFloat(warehouse.boxDeliveryBase),
                    box_delivery_coeff_expr: parseFloat(warehouse.boxDeliveryCoeffExpr),
                    box_delivery_liter: parseFloat(warehouse.boxDeliveryLiter),
                    box_delivery_marketplace_base: parseFloat(warehouse.boxDeliveryMarketplaceBase),
                    box_delivery_marketplace_coeff_expr: parseFloat(warehouse.boxDeliveryMarketplaceCoeffExpr),
                    box_delivery_marketplace_liter: parseFloat(warehouse.boxDeliveryMarketplaceLiter),
                    box_storage_base: parseFloat(warehouse.boxStorageBase),
                    box_storage_coeff_expr: parseFloat(warehouse.boxStorageCoeffExpr),
                    box_storage_liter: parseFloat(warehouse.boxStorageLiter),
                    updated_at: knex.fn.now()
                };

                // Используем upsert для обновления существующих записей
                await knex("wb_tariffs")
                    .insert(tariffData)
                    .onConflict(["date", "warehouse_name"])
                    .merge(tariffData);
            }

            console.log(`Тарифы для ${warehouses.length} складов успешно сохранены`);

        } catch (error) {
            console.error("Ошибка при сохранении тарифов:", error);
            throw error;
        }
    }

    /**
     * Получает и сохраняет актуальные тарифы
     */
    async updateTariffs(date?: string): Promise<void> {
        const targetDate = date || new Date().toISOString().split('T')[0];
        
        try {
            const warehouses = await this.fetchTariffs(targetDate);
            await this.saveTariffs(targetDate, warehouses);
            console.log(`Тарифы для даты ${targetDate} успешно обновлены`);
        } catch (error) {
            console.error(`Ошибка при обновлении тарифов для ${targetDate}:`, error);
            throw error;
        }
    }

    /**
     * Получает тарифы из базы данных для указанной даты, отсортированные по коэффициенту хранения
     */
    async getTariffsFromDB(date: string): Promise<any[]> {
        try {
            const tariffs = await knex("wb_tariffs")
                .where("date", date)
                .orderBy("box_storage_coeff_expr", "asc")
                .select("*");

            return tariffs;
        } catch (error) {
            console.error("Ошибка при получении тарифов из БД:", error);
            throw error;
        }
    }
}