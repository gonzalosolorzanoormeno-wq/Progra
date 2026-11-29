import User from './user.js';
import Student from './student.js';
import Advisor from './advisor.js';
import AdvisorLine from './advisor_line.js';
import Project from './project.js';
import ProjectMember from './project_member.js';
import AdvisoryRequest from './advisory_request.js';
import Deliverable from './deliverable.js';
import DeliverableSubmission from './deliverable_submission.js';
import SubmissionComment from './submission_comment.js';

// HU-1
User.hasOne(Student, { foreignKey: 'user_id', as: 'student' });
Student.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasOne(Advisor, { foreignKey: 'user_id', as: 'advisor' });
Advisor.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// HU-2
Project.belongsTo(Advisor, { foreignKey: 'advisor_id', as: 'advisor' });
Advisor.hasMany(Project, { foreignKey: 'advisor_id', as: 'projects' });

Project.hasMany(ProjectMember, { foreignKey: 'project_id', as: 'members' });
ProjectMember.belongsTo(Project, { foreignKey: 'project_id', as: 'project' });

ProjectMember.belongsTo(Student, { foreignKey: 'student_id', as: 'student' });
Student.hasMany(ProjectMember, { foreignKey: 'student_id', as: 'memberships' });

// HU-3
Advisor.hasMany(AdvisorLine, { foreignKey: 'advisor_id', as: 'lines' });
AdvisorLine.belongsTo(Advisor, { foreignKey: 'advisor_id', as: 'advisor' });

Project.hasMany(AdvisoryRequest, { foreignKey: 'project_id', as: 'requests' });
AdvisoryRequest.belongsTo(Project, { foreignKey: 'project_id', as: 'project' });

Advisor.hasMany(AdvisoryRequest, { foreignKey: 'advisor_id', as: 'requests' });
AdvisoryRequest.belongsTo(Advisor, { foreignKey: 'advisor_id', as: 'advisor' });

// HU-4
Project.hasMany(Deliverable, { foreignKey: 'project_id', as: 'deliverables' });
Deliverable.belongsTo(Project, { foreignKey: 'project_id', as: 'project' });

Deliverable.hasMany(DeliverableSubmission, {
  foreignKey: 'deliverable_id',
  as: 'submissions',
});
DeliverableSubmission.belongsTo(Deliverable, {
  foreignKey: 'deliverable_id',
  as: 'deliverable',
});

DeliverableSubmission.belongsTo(Student, { foreignKey: 'submitted_by', as: 'student' });
Student.hasMany(DeliverableSubmission, { foreignKey: 'submitted_by', as: 'submissions' });

// HU-5
DeliverableSubmission.hasMany(SubmissionComment, {
  foreignKey: 'submission_id',
  as: 'comments',
});
SubmissionComment.belongsTo(DeliverableSubmission, {
  foreignKey: 'submission_id',
  as: 'submission',
});

SubmissionComment.belongsTo(User, { foreignKey: 'author_id', as: 'author' });
User.hasMany(SubmissionComment, { foreignKey: 'author_id', as: 'comments' });

export {
  User,
  Student,
  Advisor,
  AdvisorLine,
  Project,
  ProjectMember,
  AdvisoryRequest,
  Deliverable,
  DeliverableSubmission,
  SubmissionComment,
};
