import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Advisor = sequelize.define(
  'Advisor',
  {
    user_id: { type: DataTypes.INTEGER, primaryKey: true },
    grado_academico: { type: DataTypes.STRING(50), allowNull: false },
    departamento: { type: DataTypes.STRING(100), allowNull: false },
    experiencia: { type: DataTypes.TEXT, allowNull: true },
    cupo_maximo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
  },
  {
    tableName: 'advisors',
    timestamps: false,
  }
);

export default Advisor;
