# InvoicePro - Invoice & Margin Calculator

This is an advanced web application designed to replace complex Excel sheets for creating and managing invoices for tyre and battery businesses. It features a robust serverless architecture, role-based access control via Cloudflare Access, and a clean, modern user interface.

## Architecture: Cloudflare Serverless Stack

This application is built on a modern, secure, and cost-effective serverless stack that runs entirely on Cloudflare's global network.

-   **Frontend**: A responsive React 19 single-page application built with Vite. All calculations and business logic are executed on the client side.
-   **Hosting**: The static Vite build is deployed to **Cloudflare Pages**, providing world-class performance and reliability.
-   **API Layer**: A minimal, secure API is built using **Cloudflare Pages Functions**. These serverless functions handle all database interactions.
-   **Database**: All application data (users, invoices, coupons, RSA plans) is stored in **Cloudflare D1**, a serverless SQL database.
-   **Security**: Access to the entire application (both the frontend and the API) is protected by **Cloudflare Access**, which enforces authentication for company users before they can even reach the application.

This architecture provides a highly scalable, secure, and maintenance-free solution with zero ongoing hosting costs under the free tier.

## Core Features

-   **Multiple Invoice Templates**: Tyre, Standard Battery, and Outsourced Fitment Battery.
-   **Secure RBAC**: "Admin" and "User" roles are defined in the database and enforced at the API level. Authentication is handled by Cloudflare Access.
-   **Centralized, Persistent Data**: All data is stored in a shared D1 database, accessible to all authorized users.
-   **Immutable Invoices**: Saved invoices are stored as immutable JSON snapshots, ensuring historical accuracy.
-   **Full Invoice Lifecycle**: Create and save invoices, and view the history of all invoices.
-   **Dynamic Admin Panel**: Admins can manage coupons and RSA plans directly from the UI.
