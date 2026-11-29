import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const Student = sequelize.define(
  'Student',
  {
    user_id: { type: DataTypes.INTEGER, primaryKey: true },
    codigo_alumno: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    carrera: { type: DataTypes.STRING(100), allowNull: false },
    ciclo: { type: DataTypes.STRING(30), allowNull: false },
  },
  {
    tableName: 'students',
    timestamps: false,
  }
);

export default Student;
