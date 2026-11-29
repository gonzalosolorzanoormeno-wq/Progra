import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const AdvisorLine = sequelize.define(
  'AdvisorLine',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    advisor_id: { type: DataTypes.INTEGER, allowNull: false },
    linea_investigacion: { type: DataTypes.STRING(120), allowNull: false },
  },
  {
    tableName: 'advisor_lines',
    timestamps: false,
  }
);

export default AdvisorLine;
