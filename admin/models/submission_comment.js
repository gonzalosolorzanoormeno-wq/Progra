import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const SubmissionComment = sequelize.define(
  'SubmissionComment',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    submission_id: { type: DataTypes.INTEGER, allowNull: false },
    author_id: { type: DataTypes.INTEGER, allowNull: false },
    tipo: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'comentario' },
    contenido: { type: DataTypes.TEXT, allowNull: false },
  },
  {
    tableName: 'submission_comments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

export default SubmissionComment;
