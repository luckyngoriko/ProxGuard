import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Default English translations (will be split later if large)
const resources = {
    en: {
        translation: {
            common: {
                loading: "Loading...",
                error: "Something went wrong",
                retry: "Retry",
                manage: "Manage",
                status: {
                    healthy: "Healthy",
                    stopped: "Stopped",
                    restarting: "Restarting...",
                    failed: "Failed",
                    building: "Building...",
                }
            },
            dashboard: {
                title: "Dashboard",
                welcome: "Welcome back",
                new_deployment: "New Deployment",
                empty_state: "You haven't launched anything yet."
            },
            // T-431: UX Safety Controls
            controls: {
                restart: {
                    label: "Restart",
                    unavailable_tooltip: "Restart will be available in a future update."
                },
                settings: {
                    label: "Settings",
                    unavailable_tooltip: "Advanced configuration is not available yet."
                },
                unavailable_toast: "This action is not available yet."
            },
            danger: {
                title: "Danger Zone",
                text: "Deleting a service is irreversible. This action cannot be undone.",
                delete_button: "Delete Service",
                delete_unavailable_toast: "Delete is not available yet.",
                modal: {
                    title: "Delete service?",
                    body: "This will permanently remove the service and all related configuration.",
                    cancel: "Cancel",
                    confirm: "Delete permanently"
                }
            },
            // T-432: Empty States + First-Time Experience
            empty: {
                dashboard: {
                    title: "No services yet",
                    body: "Your infrastructure is ready. Start by deploying your first service — it only takes a few minutes.",
                    cta: "Create your first service",
                    hint: "Most people start with a Static Website or WordPress."
                },
                timeline: {
                    title: "No activity yet",
                    body: "Events will appear here when something happens to your service."
                }
            },
            wizard: {
                helper: {
                    title: "Not sure where to start?",
                    body: "A static website is the fastest way to get something online."
                },
                step1_title: "What are we building?",
                step2_title: "Configure Details",
                step3_title: "Simulation & Safety Check",
                step4_title: "Deployment Successful",
                step2: {
                    name_label: "Service Name",
                    name_placeholder: "my-awesome-app",
                    project_label: "Project",
                    project_placeholder: "default",
                    runtime_label: "Runtime",
                    runtime_docker: "Docker",
                    runtime_kubernetes: "Kubernetes",
                    runtime_nomad: "Nomad",
                    image_label: "Docker Image",
                    image_placeholder: "nginx:1.25",
                    ports_label: "Ports",
                    ports_add: "Add port",
                    container_port: "Container",
                    host_port: "Host",
                    public_toggle: "Public",
                    env_label: "Environment Variables",
                    env_add: "Add variable",
                    env_key: "Key",
                    env_value: "Value"
                },
                templates: {
                    static_title: "Static Website",
                    static_desc: "For portfolios, landing pages, and HTML.",
                    blog_title: "Blog / CMS",
                    blog_desc: "WordPress, Ghost, or a content site.",
                    container_title: "Custom Container",
                    container_desc: "Any Docker image for advanced users."
                },
                actions: {
                    next: "Next",
                    back: "Back",
                    cancel: "Cancel",
                    simulate: "Verify & Simulate",
                    simulating: "Simulating...",
                    deploy: "Deploy Now",
                    deploying: "Deploying...",
                    view_status: "View Service Status"
                },
                success: {
                    title: "You are live! 🚀",
                    body: "Your service has been queued for deployment.",
                    release_label: "Release ID"
                }
            },
            service: {
                waiting_for_events: "This service is preparing. Activity will appear shortly."
            },
            // T-434: Onboarding + Token Entry
            onboarding: {
                title: "Welcome to ProxGuard",
                subtitle: "Your gateway to secure, self-hosted deployments",
                what: {
                    title: "What is ProxGuard?",
                    body: "ProxGuard is your personal deployment platform. It lets you safely run websites, apps, and services on your own infrastructure — with automatic security checks before anything goes live."
                },
                why_token: {
                    title: "Why do I need a token?",
                    body: "Your access token connects this interface to your ProxGuard server. It proves you're authorized to manage deployments. Without it, the app can't communicate with your infrastructure."
                },
                where_token: {
                    title: "Where do I get my token?",
                    body: "Your administrator or setup guide should have provided you with an access token. If you don't have one yet, contact the person who set up your ProxGuard instance."
                },
                cta: {
                    enter_token: "Enter access token"
                },
                privacy: "Your token is stored locally in your browser. It is never sent to any third parties."
            },
            token: {
                title: "Connect to ProxGuard",
                placeholder: "Paste your access token here",
                show: "Show",
                hide: "Hide",
                test_connection: "Test connection",
                testing: "Testing...",
                connected: "Connected successfully",
                saved: "Token saved",
                disconnect: "Disconnect",
                disconnect_confirm: "Disconnect from ProxGuard?"
            },
            errors: {
                access_denied: "Access denied. Check your token.",
                whoami_access_denied: "Recognized but not authorized",
                whoami_unavailable: "Permission info unavailable",
                // T-438: Permission errors
                insufficient_scope: {
                    title: "Permission required",
                    body: "Your current token doesn't have access to this feature.",
                    cta_profiles: "Switch profile"
                },
                // T-440: Error taxonomy
                network: {
                    title: "Connection failed",
                    body: "Cannot reach ProxGuard right now. Check your connection and try again."
                },
                timeout: {
                    title: "Request timed out",
                    body: "The server is taking too long to respond. Please try again."
                },
                server: {
                    title: "Server error",
                    body: "ProxGuard is having trouble. Please try again in a moment."
                },
                not_found: {
                    title: "Not found",
                    body: "The resource you're looking for doesn't exist or has been removed."
                },
                validation: {
                    title: "Invalid input",
                    body: "Please review your input and try again."
                },
                conflict: {
                    title: "Conflict detected",
                    body: "Someone else may have modified this resource. Please refresh and try again."
                },
                rate_limited: {
                    title: "Too many requests",
                    body: "Please wait a moment before trying again."
                },
                unknown: {
                    title: "Something went wrong",
                    body: "An unexpected error occurred. Please try again."
                }
            },
            // T-440: Auth errors
            auth: {
                unauthorized: {
                    title: "Not authenticated",
                    body: "Your session has expired or your token is invalid. Please reconnect."
                },
                insufficient_scope: {
                    title: "Permission required",
                    body: "Your access token doesn't have permission for this action."
                }
            },
            // T-440: Event messages
            events: {
                apply_ok: {
                    title: "Deployed successfully",
                    body: "Configuration applied successfully.",
                    body_dns: "DNS configuration updated.",
                    body_container: "Service started successfully."
                },
                apply_reject: {
                    title: "Deployment rejected",
                    body: "The deployment was rejected. Check the details for more information."
                },
                apply_failed: {
                    title: "Deployment failed",
                    body: "The deployment could not be completed.",
                    body_image: "Could not download the application image."
                },
                policy_block: {
                    title: "Blocked by policy",
                    body: "This deployment was blocked because it doesn't meet security requirements."
                },
                integrity_reject: {
                    title: "Integrity check failed",
                    body: "The release failed integrity verification and was rejected."
                },
                health_ok: {
                    title: "Health check passed",
                    body: "The service is responding normally."
                },
                health_failed: {
                    title: "Health check failed",
                    body: "The service is not responding as expected.",
                    body_timeout: "Health check timed out. Retrying..."
                },
                user_action: {
                    title: "User action",
                    body: "An action was performed by a user."
                },
                simulation_passed: {
                    title: "Simulation passed",
                    body: "All checks completed successfully."
                },
                simulation_failed: {
                    title: "Simulation failed",
                    body: "One or more checks did not pass."
                },
                unknown: {
                    title: "Activity",
                    body: "An event occurred."
                }
            },
            // T-438: Permission-related copy
            permissions: {
                required: "Permission required",
                switch_profile: "Switch profile to access this feature",
                not_permitted_tooltip: "Your token doesn't have permission for this action.",
                not_permitted_toast: "This action requires additional permissions.",
                token_missing_scope: "Your token can't {{action}}. Switch profile or use a different token.",
                // T-439: Human-readable permission messages
                missing: {
                    title: "Permission required",
                    scopes_label: "Missing permissions",
                    needs: "This action requires",
                    body: {
                        read_services: "Your access token doesn't allow viewing the service dashboard. You may need a token with broader read access.",
                        read_audit: "Your access token doesn't allow viewing activity logs. You may need a token with audit access.",
                        read_releases: "Your access token doesn't allow viewing releases. You may need a token with release read access.",
                        write_runs: "Your access token doesn't allow creating simulations. You may need a token with simulation permissions.",
                        write_releases: "Your access token doesn't allow deploying releases. You may need a token with deployment permissions."
                    }
                }
            },
            // T-439/T-440: Support copy
            support: {
                request_access: "Request access",
                copy_request: "Copy support request",
                copy_success: "Request text copied to clipboard",
                copied: "Copied to clipboard",
                copy_failed: "Failed to copy"
            },
            // T-440: Action labels
            actions: {
                retry: "Try again",
                go_profiles: "Go to connections",
                request_access: "Request access",
                back: "Go back",
                wait: "Please wait",
                refresh: "Refresh",
                contact_support: "Contact support",
                review_inputs: "Review inputs"
            },
            // T-441: Managed Mode
            managed: {
                status: {
                    title: "Managed Agent",
                    agent_label: "Agent",
                    runtime_label: "Runtime",
                    uptime_label: "Uptime",
                    container_label: "Container",
                    connected: "Connected",
                    running: "Running",
                    stopped: "Stopped",
                    unknown: "Unknown",
                    uptime_hours: "{{hours}}h {{minutes}}m",
                    uptime_minutes: "{{minutes}}m",
                    unreachable_title: "Agent not reachable",
                    unreachable_body: "Cannot connect to the managed agent. Please check that the agent is running on your server."
                },
                onboarding: {
                    title: "Set up Managed Mode",
                    subtitle: "Connect your VPS to ProxGuard with a single command",
                    copy_command: "Copy bootstrap command",
                    copied: "Command copied!",
                    success: "Agent connected successfully!",
                    cta: "Connect my server (Managed)"
                },
                bootstrap: {
                    step1_title: "Copy the bootstrap command",
                    step1_body: "Run this command on your server to install and start the ProxGuard agent.",
                    step2_title: "Confirm execution",
                    step2_body: "Have you run the command on your server?",
                    step2_hint: "The agent should start automatically after installation.",
                    step3_title: "Checking connection",
                    endpoint_label: "Agent endpoint",
                    next: "Next",
                    confirm_ran: "I ran it",
                    checking: "Looking for your agent...",
                    checking_hint: "This may take a few moments.",
                    error_title: "Could not connect to agent",
                    error_body: "Make sure the bootstrap command completed successfully and your server is reachable.",
                    success_title: "Connected!"
                },
                service: {
                    banner_title: "Managed by Agent",
                    banner_body: "This service is managed by the ProxGuard agent on your server."
                },
                rerun_bootstrap: "Re-run bootstrap command"
            },
            header: {
                connected: "Connected",
                disconnect: "Disconnect",
                account: "Account"
            },
            // T-435: Account Screen + Token Lifecycle
            account: {
                title: "Account",
                connection: {
                    title: "Connection Status",
                    connected: "Connected",
                    not_connected: "Not connected",
                    endpoint: "Endpoint",
                    backend_version: "Backend version",
                    last_check: "Last successful check",
                    unknown: "Unknown"
                },
                token: {
                    title: "Access Token",
                    masked_label: "Current token",
                    replace: "Replace token",
                    disconnect: "Disconnect",
                    disconnect_warning: "This will remove the token from this browser. You will need to enter it again to reconnect."
                },
                diagnostics: {
                    title: "Diagnostics",
                    description: "Share this information with support if you need help.",
                    copy: "Copy diagnostics",
                    download: "Download diagnostics.json",
                    copied: "Diagnostics copied to clipboard"
                }
            },
            token_replace: {
                title: "Replace access token",
                body: "Enter your new access token below. The old token will be replaced.",
                test: "Test connection",
                save: "Save & replace",
                cancel: "Cancel",
                success: "Token updated",
                testing: "Testing..."
            },
            // T-436: Multi-Environment Profiles
            profiles: {
                title: "Connections",
                empty: "No connections yet",
                add: "Add connection",
                active: "Active",
                use: "Use",
                edit: "Edit",
                delete: "Delete",
                delete_confirm_title: "Delete connection?",
                delete_confirm_body: "This will remove the connection \"{{name}}\". You can add it again later.",
                delete_last_warning: "This is your only connection. Deleting it will disconnect you completely.",
                deleted: "Connection deleted",
                switched: "Switched to {{name}}",
                created: "Connection created",
                updated: "Connection updated",
                name: "Connection name",
                name_placeholder: "e.g. Production, Staging, Local",
                endpoint: "Endpoint URL",
                endpoint_placeholder: "https://api.example.com",
                token: "Access token",
                test_connection: "Test connection",
                save_connection: "Save connection",
                create_connection: "Create connection",
                edit_connection: "Edit connection",
                testing: "Testing...",
                test_success: "Connection successful",
                last_used: "Last used",
                never_used: "Never used",
                suggestions: {
                    production: "Production",
                    staging: "Staging",
                    local: "Local",
                    development: "Development"
                }
            },
            onboarding_v2: {
                title: "Connect to ProxGuard",
                subtitle: "Set up your first connection to get started",
                cta_create: "Create connection",
                cta_existing: "I already have a connection",
                select_profile: "Select a connection"
            },
            header_v2: {
                connected_to: "Connected: {{name}}",
                not_connected: "Not connected",
                manage_connections: "Manage connections",
                workspace_label: "Workspace: {{name}}",
                workspace_badge_local: "Local",
                workspace_badge_staging: "Staging",
                workspace_badge_production: "Production"
            },
            // T-437: Workspaces + Identity
            workspace: {
                title: "Workspace",
                subtitle: "Your current connection and environment",
                connection: {
                    title: "Connection",
                    status_ok: "Connected and healthy",
                    status_fail: "Connection issue"
                },
                endpoint: "Endpoint",
                environment: "Environment",
                permissions: {
                    title: "Permissions",
                    loading: "Checking permissions...",
                    unavailable: "Permission info not available",
                    actor_label: "Signed in as",
                    scopes_label: "Allowed actions"
                },
                production_banner: "You are in Production. Changes affect live traffic.",
                actions: {
                    manage_connections: "Manage connections",
                    view_diagnostics: "View diagnostics"
                }
            },
            projects: {
                title: "Projects",
                none: "No project",
                create: "Create project",
                assign_label: "Project",
                filter_label: "Filter by project",
                filter_all: "All projects",
                new_project_placeholder: "New project name",
                created: "Project created",
                deleted: "Project deleted",
                assigned: "Service assigned to {{project}}"
            },
            // T-443: Billing
            billing: {
                estimate_title: "Monthly Estimate",
                base_service: "Base Service",
                replicas: "Replicas",
                cpu: "CPU",
                memory: "Memory",
                dns_zone: "DNS Zone",
                ingress_tls: "TLS Certificate",
                team_seats: "Team Seats",
                monthly_total: "Monthly Total",
                no_hidden_fees: "No hidden fees • No egress charges"
            },
            // T-444: Team/RBAC
            team: {
                title: "Team",
                subtitle: "Manage team members and access",
                members: "Members",
                invite_member: "Invite Member",
                pending_invites: "Pending Invites",
                expires: "Expires",
                email_placeholder: "Enter email address",
                send_invite: "Send Invite",
                role_changed: "Role updated",
                member_removed: "Member removed",
                invite_sent: "Invitation sent"
            }
        }
    }
};

i18n
    .use(initReactI18next)
    .init({
        resources,
        lng: "en",
        interpolation: {
            escapeValue: false
        }
    });

export default i18n;
