import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const DeliverableSubmission = sequelize.define(
  'DeliverableSubmission',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    deliverable_id: { type: DataTypes.INTEGER, allowNull: false },
    submitted_by: { type: DataTypes.INTEGER, allowNull: false },
    version: { type: DataTypes.INTEGER, allowNull: false },
    enlace_documento: { type: DataTypes.TEXT, allowNull: false },
    descripcion: { type: DataTypes.TEXT, allowNull: false },
    entregado_con_retraso: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    desenlace: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'en_revision',
    },
  },
  {
    tableName: 'deliverable_submissions',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

export default DeliverableSubmission;
