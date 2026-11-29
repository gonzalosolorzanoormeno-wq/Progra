import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombres: { type: DataTypes.STRING(100), allowNull: false },
    apellidos: { type: DataTypes.STRING(100), allowNull: false },
    correo: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING(255), allowNull: false },
    rol: { type: DataTypes.STRING(20), allowNull: false },
    telefono: { type: DataTypes.STRING(30), allowNull: true },
    estado: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'activo' },
    motivo_bloqueo: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: 'users',
    timestamps: false,
  }
);

export default User;
