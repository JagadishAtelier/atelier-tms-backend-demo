import { sequelize } from "../../../db/index.js";
import { DataTypes } from "sequelize";

const Tasktiming = sequelize.define(
    "tasktiming",
    {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true,
        },
        task_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: {
                model: "task",
                key: "id",
            },
        },
        start_time: {
            type: DataTypes.TIME,
            allowNull: true,
        },
        end_time: {
            type: DataTypes.TIME,
            allowNull: true,
        },
        duration_hours: {
            type: DataTypes.FLOAT,
            allowNull: true,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
    },
    {
        tableName: "tasktimings",
        timestamps: true,
        paranoid: true,
    }
);

export default Tasktiming;
