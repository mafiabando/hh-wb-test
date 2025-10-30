/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function up(knex) {
    return knex.schema.createTable("wb_tariffs", (table) => {
        table.increments("id").primary();
        table.date("date").notNullable();
        table.timestamp("created_at").defaultTo(knex.fn.now());
        table.timestamp("updated_at").defaultTo(knex.fn.now());
        
        // Данные о складе
        table.string("warehouse_name").notNullable();
        table.string("geo_name").notNullable();
        
        // Коэффициенты доставки
        table.decimal("box_delivery_base", 10, 2).notNullable();
        table.decimal("box_delivery_coeff_expr", 10, 2).notNullable();
        table.decimal("box_delivery_liter", 10, 2).notNullable();
        table.decimal("box_delivery_marketplace_base", 10, 2).notNullable();
        table.decimal("box_delivery_marketplace_coeff_expr", 10, 2).notNullable();
        table.decimal("box_delivery_marketplace_liter", 10, 2).notNullable();
        
        // Коэффициенты хранения
        table.decimal("box_storage_base", 10, 2).notNullable();
        table.decimal("box_storage_coeff_expr", 10, 2).notNullable();
        table.decimal("box_storage_liter", 10, 2).notNullable();
        
        // Составной уникальный ключ: дата + склад
        table.unique(["date", "warehouse_name"]);
        
        // Индексы для быстрого поиска
        table.index("date");
        table.index("warehouse_name");
    });
}

/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function down(knex) {
    return knex.schema.dropTable("wb_tariffs");
}
