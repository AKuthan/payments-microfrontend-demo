// The real entry point is loaded with a dynamic import.
// Module Federation needs this asynchronous step: it gives webpack a moment to decide which
// copy of each shared dependency (React, antd, ...) to use before any application code runs.
void import('./bootstrap');

export {};
