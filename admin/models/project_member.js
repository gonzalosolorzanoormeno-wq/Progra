import { DataTypes } from 'sequelize';
import sequelize from '../../configs/database.js';

const ProjectMember = sequelize.define(
  'ProjectMember',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    project_id: { type: DataTypes.INTEGER, allowNull: false },
    student_id: { type: DataTypes.INTEGER, allowNull: false },
    es_responsable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  {
    tableName: 'project_members',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

export default ProjectMember;
