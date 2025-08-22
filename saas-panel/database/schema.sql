-- SaaS Panel Database Schema for MMOSinal
-- Creates comprehensive schema for user management, licensing, support, and cloud features

-- Users table - Central user management
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    company_name VARCHAR(255),
    phone VARCHAR(20),
    
    -- User status and role
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin', 'support')),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending', 'banned')),
    email_verified BOOLEAN DEFAULT FALSE,
    
    -- Subscription and billing
    subscription_status VARCHAR(20) DEFAULT 'trial' CHECK (subscription_status IN ('trial', 'active', 'expired', 'cancelled')),
    subscription_plan VARCHAR(50) DEFAULT 'basic',
    subscription_expires_at TIMESTAMP,
    trial_ends_at TIMESTAMP DEFAULT (NOW() + INTERVAL '30 days'),
    
    -- Tracking
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login TIMESTAMP,
    login_count INTEGER DEFAULT 0,
    
    -- Security
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    two_factor_secret VARCHAR(32),
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP,
    email_verification_token VARCHAR(255)
);

-- License keys table - Manages all license keys
CREATE TABLE IF NOT EXISTS license_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_key VARCHAR(255) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- License details
    product_name VARCHAR(100) DEFAULT 'MMOSinal Pro',
    license_type VARCHAR(50) DEFAULT 'standard' CHECK (license_type IN ('trial', 'standard', 'professional', 'enterprise')),
    max_installations INTEGER DEFAULT 1,
    current_installations INTEGER DEFAULT 0,
    
    -- Validity
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked', 'suspended')),
    issued_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP,
    activated_at TIMESTAMP,
    last_used TIMESTAMP,
    
    -- Features
    features JSONB DEFAULT '{}', -- Store enabled features as JSON
    custom_limits JSONB DEFAULT '{}', -- Store custom limits (cloud storage, etc.)
    
    -- Tracking
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    created_by UUID REFERENCES users(id), -- Admin who created the license
    notes TEXT
);

-- License activations table - Track device activations
CREATE TABLE IF NOT EXISTS license_activations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_key_id UUID REFERENCES license_keys(id) ON DELETE CASCADE,
    
    -- Device info
    device_id VARCHAR(255) NOT NULL, -- Hardware fingerprint
    device_name VARCHAR(255),
    device_os VARCHAR(100),
    device_version VARCHAR(50),
    mac_address VARCHAR(17),
    
    -- Activation details
    activated_at TIMESTAMP DEFAULT NOW(),
    last_heartbeat TIMESTAMP DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'revoked')),
    
    -- Location tracking
    ip_address INET,
    location_country VARCHAR(2),
    location_city VARCHAR(100),
    
    UNIQUE(license_key_id, device_id)
);

-- Support tickets table
CREATE TABLE IF NOT EXISTS support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number VARCHAR(20) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Ticket details
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'general' CHECK (category IN ('general', 'technical', 'billing', 'license', 'feature_request', 'bug_report')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed')),
    
    -- Assignment
    assigned_to UUID REFERENCES users(id),
    assigned_at TIMESTAMP,
    
    -- Tracking
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    resolved_at TIMESTAMP,
    closed_at TIMESTAMP,
    
    -- Metadata
    user_agent TEXT,
    app_version VARCHAR(50),
    os_info TEXT,
    attachments JSONB DEFAULT '[]'
);

-- Support ticket messages/replies
CREATE TABLE IF NOT EXISTS support_ticket_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID REFERENCES support_tickets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Message content
    message TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT FALSE, -- Internal staff notes
    
    -- Attachments
    attachments JSONB DEFAULT '[]',
    
    -- Tracking
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Cloud backups table - Track user backups in cloud storage
CREATE TABLE IF NOT EXISTS cloud_backups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    license_key_id UUID REFERENCES license_keys(id) ON DELETE SET NULL,
    
    -- Backup details
    backup_name VARCHAR(255) NOT NULL,
    cloud_key VARCHAR(500) NOT NULL, -- S3/R2 object key
    file_size BIGINT NOT NULL,
    backup_hash VARCHAR(64),
    
    -- Metadata
    app_version VARCHAR(50),
    device_name VARCHAR(255),
    upload_date TIMESTAMP DEFAULT NOW(),
    retention_until TIMESTAMP, -- When backup expires
    
    -- Status
    status VARCHAR(20) DEFAULT 'uploaded' CHECK (status IN ('uploading', 'uploaded', 'failed', 'deleted', 'corrupted')),
    download_count INTEGER DEFAULT 0,
    last_downloaded TIMESTAMP,
    
    -- Storage info
    storage_provider VARCHAR(50) DEFAULT 'cloudflare_r2',
    storage_region VARCHAR(50),
    compression_ratio DECIMAL(5,2),
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Payments table - Track all payments and transactions
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Payment details
    payment_intent_id VARCHAR(255) UNIQUE, -- Stripe payment intent ID
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled', 'refunded')),
    
    -- Product details
    product_type VARCHAR(50) NOT NULL, -- 'license', 'subscription', 'cloud_storage'
    product_description TEXT,
    license_key_id UUID REFERENCES license_keys(id),
    
    -- Payment method
    payment_method VARCHAR(50), -- 'card', 'bank_transfer', 'paypal'
    payment_provider VARCHAR(50) DEFAULT 'stripe',
    
    -- Billing
    billing_address JSONB,
    invoice_number VARCHAR(50),
    invoice_url TEXT,
    
    -- Tracking
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    paid_at TIMESTAMP,
    refunded_at TIMESTAMP,
    refund_amount DECIMAL(10,2)
);

-- System settings for SaaS configuration
CREATE TABLE IF NOT EXISTS saas_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    description TEXT,
    category VARCHAR(50) DEFAULT 'general',
    is_public BOOLEAN DEFAULT FALSE, -- Can be accessed by non-admin users
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    updated_by UUID REFERENCES users(id)
);

-- Audit log for admin actions
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    
    -- Action details
    action VARCHAR(100) NOT NULL, -- 'create_license', 'delete_user', 'modify_settings'
    resource_type VARCHAR(50), -- 'user', 'license', 'ticket'
    resource_id VARCHAR(255),
    
    -- Details
    description TEXT,
    old_values JSONB,
    new_values JSONB,
    
    -- Context
    ip_address INET,
    user_agent TEXT,
    
    created_at TIMESTAMP DEFAULT NOW()
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    -- Notification content
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    category VARCHAR(50) DEFAULT 'general',
    
    -- Status
    read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,
    
    -- Actions
    action_url TEXT,
    action_text VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_subscription_status ON users(subscription_status);

CREATE INDEX IF NOT EXISTS idx_license_keys_user_id ON license_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_license_keys_status ON license_keys(status);
CREATE INDEX IF NOT EXISTS idx_license_keys_expires_at ON license_keys(expires_at);

CREATE INDEX IF NOT EXISTS idx_license_activations_license_key_id ON license_activations(license_key_id);
CREATE INDEX IF NOT EXISTS idx_license_activations_device_id ON license_activations(device_id);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_to ON support_tickets(assigned_to);

CREATE INDEX IF NOT EXISTS idx_cloud_backups_user_id ON cloud_backups(user_id);
CREATE INDEX IF NOT EXISTS idx_cloud_backups_status ON cloud_backups(status);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- Insert default admin user and settings
INSERT INTO users (email, password_hash, first_name, last_name, role, email_verified) 
VALUES ('admin@mmosinal.com', '$2b$10$placeholder_hash', 'System', 'Administrator', 'admin', TRUE)
ON CONFLICT (email) DO NOTHING;

-- Insert default SaaS settings
INSERT INTO saas_settings (key, value, description, category, is_public) VALUES
('site_name', 'MMOSinal SaaS', 'Name of the SaaS platform', 'general', TRUE),
('support_email', 'support@mmosinal.com', 'Support contact email', 'general', TRUE),
('trial_duration_days', '30', 'Default trial duration in days', 'licensing', FALSE),
('max_cloud_storage_gb', '10', 'Maximum cloud storage per user in GB', 'storage', FALSE),
('backup_retention_days', '90', 'How long to keep cloud backups', 'storage', FALSE),
('stripe_public_key', '', 'Stripe publishable key', 'payments', TRUE),
('stripe_secret_key', '', 'Stripe secret key', 'payments', FALSE),
('email_from_address', 'noreply@mmosinal.com', 'From address for system emails', 'email', FALSE),
('smtp_host', '', 'SMTP server host', 'email', FALSE),
('smtp_port', '587', 'SMTP server port', 'email', FALSE),
('smtp_username', '', 'SMTP username', 'email', FALSE),
('smtp_password', '', 'SMTP password', 'email', FALSE)
ON CONFLICT (key) DO NOTHING;