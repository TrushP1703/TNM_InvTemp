# InvoicePro - Deployment & Runbook

This guide provides instructions for setting up, running, and deploying the InvoicePro application on the Cloudflare serverless platform.

## Prerequisites

- A Cloudflare account.
- A GitHub account.
- Node.js and npm installed locally.
- `wrangler` CLI: `npm install -g wrangler`.
- Authenticate wrangler: `wrangler login`.

## 1. One-Time Setup: Cloudflare D1 Database

This application requires a Cloudflare D1 database. You only need to do this once for your production environment.

1.  **Create the Database:** Run the following command. This will output the database name and ID.
    ```bash
    wrangler d1 create invoicepro-db
    ```
2.  **Apply Schema & Seed Data:** Run the migration to create all necessary tables and add sample data.
    ```bash
    # Note: Replace 'invoicepro-db' if you used a different name in the previous step
    wrangler d1 execute invoicepro-db --file=./migrations/0000_init.sql
    ```
3.  **Update `wrangler.toml`:** Open the `wrangler.toml` file and paste the `database_id` from step 1 into the corresponding field. This is crucial for local development to connect to your remote DB.
    ```toml
    # wrangler.toml
    ...
    database_id = "<paste-your-database-id-here>"
    ```
4.  **Important:** After applying the migration, you MUST edit `migrations/0000_init.sql` to change the default admin user's email to your own.
    ```sql
    -- Edit this line with the email you will use to log in via Cloudflare Access
    INSERT INTO users (id, email, role) VALUES ('...', 'your-email@example.com', 'Admin');
    ```
    Then, run the migration command from step 2 again to update the user in the database.

## 2. Local Development

With the D1 database set up and configured in `wrangler.toml`, you can now run the full application locally.

1.  **Install Dependencies:**
    ```bash
    npm install
    ```
2.  **Run the Dev Server:** This single command starts the Vite frontend and the Cloudflare Functions backend, with live-reloading enabled.
    ```bash
    npm run dev
    ```
The application will be available at `http://localhost:8788`. The development server automatically bypasses Cloudflare Access authentication and provides a mock 'Admin' user, allowing for full functionality locally. It connects to your **remote** D1 database specified in `wrangler.toml`.

## 3. Production Deployment on Cloudflare Pages

### Step 1: Push Code to GitHub

Ensure your project, including the `wrangler.toml` and `migrations` directory, is pushed to a GitHub repository.

### Step 2: Create the Cloudflare Pages Project

1.  Log in to your Cloudflare dashboard.
2.  Go to **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3.  Select your GitHub repository.
4.  In the **Build settings**:
    -   **Framework preset**: `Vite`
    -   **Build command**: `npm run build`
    -   **Build output directory**: `/dist`
5.  Click **Save and Deploy**.

### Step 3: Bind the D1 Database to the Pages Project

1.  After the first deployment, go to your new Pages project's settings page.
2.  Navigate to **Settings** > **Functions** > **D1 database bindings**.
3.  Click **Add binding**.
    -   **Variable name**: `DB` (This MUST match the `binding` name in `wrangler.toml`).
    -   **D1 database**: Select the `invoicepro-db` database you created earlier.
4.  Click **Save**. This will trigger a new deployment with the database connected.

### Step 4: Secure the Application with Cloudflare Access

This is the final step to ensure only authorized users can access your application.

1.  In the Cloudflare dashboard, navigate to the **Zero Trust** dashboard.
2.  Go to **Access** > **Applications**.
3.  Click **Add an application** and choose **Self-hosted**.
4.  Configure the application:
    -   **Application name**: `InvoicePro`
    -   **Application domain**: Select your Pages domain (e.g., `invoicepro.pages.dev`).
    -   **Identity providers**: Choose your provider (e.g., Google) or select "One-time PIN".
5.  Create an **Access Policy**:
    -   **Action**: `Allow`
    -   **Create a rule**:
        -   **Selector**: `Emails ending in`
        -   **Value**: `@yourcompany.com` (or a list of specific emails that match users in your database).
6.  On the **Settings** tab for the Access application, enable the **`cf-access-jwt-assertion` header**. This provides the JWT to your Functions for user identification.
7.  Click **Add application**.

**Deployment is complete.** Only users who can authenticate via Access and whose email exists in the `users` table will be able to use the app.