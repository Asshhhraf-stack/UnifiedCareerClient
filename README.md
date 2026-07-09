# Unified API Middleware - Frontend Client

This repository focuses on the frontend implementation of the Unified API Middleware system, designed to provide a complete user interface that seamlessly interacts with the pre-existing backend rate calculation engine.

## Project Scope & Architecture

### 1. Development Breakdown
* **Backend API (Middleware):** Credit to `[lvkmannn]`, which handles the core integration of courier services (City-Link, Poslaju, and J&T) and domestic postage rate calculations.
* **Frontend Client (UI):** Developed entirely by me to establish a decoupled full-stack workflow, adding data presentation, form validation, and client-side error management.

### 2. UI Component Specifications
The frontend application was engineered with the following technical stack and features:
* **Language & Framework:** Built using JavaScript (JSX) with React 19 for a component-based interface.
* **Build Tool & Server:** Powered by Vite for fast bundling and hot module replacement during development.
* **Styling & Typography:** Implemented with Custom CSS utilizing the Inter font family for a modern look.
* **State Management:** Managed dynamic user inputs and calculated results locally via React `useState`.
* **Input Validation:** Processed client-side constraints manually within JS code to ensure data integrity before API calls.
* **Data Fetching:** Executed communication with the backend middleware using the native browser `fetch()` API.
* **Traffic Control:** Designed with asynchronous handling to gracefully capture and display HTTP 429 (Rate Limit) error states.
