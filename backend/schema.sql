-- Project Change Desk schema (generated from app/models.py; SQLite dialect).
-- PostgreSQL: set DATABASE_URL=postgresql+psycopg://... and the same models create the equivalent schema.

CREATE TABLE organisations (
	id INTEGER NOT NULL, 
	slug VARCHAR(40) NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	branding JSON NOT NULL, 
	settings JSON NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (slug)
);

CREATE TABLE projects (
	id INTEGER NOT NULL, 
	org_id INTEGER NOT NULL, 
	code VARCHAR(20) NOT NULL, 
	name VARCHAR(120) NOT NULL, 
	description TEXT NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (org_id, code), 
	FOREIGN KEY(org_id) REFERENCES organisations (id)
);
CREATE INDEX ix_projects_org_id ON projects (org_id);

CREATE TABLE users (
	id INTEGER NOT NULL, 
	org_id INTEGER NOT NULL, 
	email VARCHAR(200) NOT NULL, 
	full_name VARCHAR(120) NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	department VARCHAR(40) NOT NULL, 
	password_hash VARCHAR(200) NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_user_role CHECK (role IN ('designer', 'reviewer', 'marketing')), 
	FOREIGN KEY(org_id) REFERENCES organisations (id), 
	UNIQUE (email)
);
CREATE INDEX ix_users_org_id ON users (org_id);

CREATE TABLE document_versions (
	id INTEGER NOT NULL, 
	org_id INTEGER NOT NULL, 
	project_id INTEGER NOT NULL, 
	version_number INTEGER NOT NULL, 
	original_filename VARCHAR(255) NOT NULL, 
	mime_type VARCHAR(80) NOT NULL, 
	size_bytes INTEGER NOT NULL, 
	sha256 VARCHAR(64) NOT NULL, 
	content_text TEXT NOT NULL, 
	original_bytes BLOB NOT NULL, 
	uploaded_by INTEGER NOT NULL, 
	uploaded_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (project_id, version_number), 
	FOREIGN KEY(org_id) REFERENCES organisations (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id), 
	FOREIGN KEY(uploaded_by) REFERENCES users (id)
);
CREATE INDEX ix_versions_org_project ON document_versions (org_id, project_id);

CREATE TABLE ai_comparisons (
	id INTEGER NOT NULL, 
	org_id INTEGER NOT NULL, 
	project_id INTEGER NOT NULL, 
	base_version_id INTEGER NOT NULL, 
	target_version_id INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	model VARCHAR(60) NOT NULL, 
	prompt_version VARCHAR(20) NOT NULL, 
	raw_response TEXT, 
	error_code VARCHAR(40), 
	error_message TEXT, 
	attempt_count INTEGER NOT NULL, 
	input_tokens INTEGER NOT NULL, 
	output_tokens INTEGER NOT NULL, 
	latency_ms INTEGER NOT NULL, 
	created_by INTEGER NOT NULL, 
	created_at DATETIME NOT NULL, 
	completed_at DATETIME, 
	PRIMARY KEY (id), 
	UNIQUE (base_version_id, target_version_id), 
	FOREIGN KEY(org_id) REFERENCES organisations (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id), 
	FOREIGN KEY(base_version_id) REFERENCES document_versions (id), 
	FOREIGN KEY(target_version_id) REFERENCES document_versions (id), 
	FOREIGN KEY(created_by) REFERENCES users (id)
);
CREATE INDEX ix_comparisons_org_created ON ai_comparisons (org_id, created_at);

CREATE TABLE detected_changes (
	id INTEGER NOT NULL, 
	org_id INTEGER NOT NULL, 
	project_id INTEGER NOT NULL, 
	comparison_id INTEGER NOT NULL, 
	field_name VARCHAR(120) NOT NULL, 
	old_value TEXT NOT NULL, 
	new_value TEXT NOT NULL, 
	evidence_old TEXT NOT NULL, 
	evidence_new TEXT NOT NULL, 
	affected_departments JSON NOT NULL, 
	suggested_action TEXT NOT NULL, 
	impact_type VARCHAR(20) NOT NULL, 
	confidence VARCHAR(10) NOT NULL, 
	is_uncertain BOOLEAN NOT NULL, 
	uncertainty_reason TEXT, 
	evidence_verified BOOLEAN NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	decided_at DATETIME, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_change_status CHECK (status IN ('pending', 'approved', 'rejected')), 
	FOREIGN KEY(org_id) REFERENCES organisations (id), 
	FOREIGN KEY(project_id) REFERENCES projects (id), 
	FOREIGN KEY(comparison_id) REFERENCES ai_comparisons (id)
);
CREATE INDEX ix_changes_org_status ON detected_changes (org_id, status);
CREATE INDEX ix_detected_changes_comparison_id ON detected_changes (comparison_id);

CREATE TABLE approval_decisions (
	id INTEGER NOT NULL, 
	org_id INTEGER NOT NULL, 
	change_id INTEGER NOT NULL, 
	reviewer_id INTEGER NOT NULL, 
	decision VARCHAR(20) NOT NULL, 
	comment TEXT NOT NULL, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(org_id) REFERENCES organisations (id), 
	FOREIGN KEY(change_id) REFERENCES detected_changes (id), 
	FOREIGN KEY(reviewer_id) REFERENCES users (id)
);
CREATE INDEX ix_approval_decisions_change_id ON approval_decisions (change_id);

CREATE TABLE notifications (
	id INTEGER NOT NULL, 
	org_id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	department VARCHAR(40) NOT NULL, 
	change_id INTEGER NOT NULL, 
	title VARCHAR(255) NOT NULL, 
	body TEXT NOT NULL, 
	is_read BOOLEAN NOT NULL, 
	read_at DATETIME, 
	created_at DATETIME NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(org_id) REFERENCES organisations (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(change_id) REFERENCES detected_changes (id)
);
CREATE INDEX ix_notifications_user_read ON notifications (user_id, is_read);
