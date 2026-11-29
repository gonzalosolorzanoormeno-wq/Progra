import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const UserActionToken = sequelize.define(
  'UserActionToken',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
    purpose: { type: DataTypes.STRING(30), allowNull: false },
    correo: { type: DataTypes.STRING(150), allowNull: false },
    user_id: { type: DataTypes.INTEGER, allowNull: true },
    created_by: { type: DataTypes.INTEGER, allowNull: true },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    used_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: 'user_action_tokens',
    timestamps: false,
  }
);

export default UserActionToken;
