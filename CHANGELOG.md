# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2025-01-09

### Added
- Initial release of PropertyWare SOAP API adapter
- Full CRUD operations for portfolios, buildings, work orders, leases, and tenants
- Built-in rate limiting (2 requests/second as per PropertyWare limits)
- Automatic retry logic with exponential backoff
- Batch operations support for efficient data processing
- TypeScript support with full type definitions
- Comprehensive error handling with detailed error messages
- Connection pooling for optimal performance
- Event emitter for request/response monitoring
- Examples for basic usage and batch operations
- Full test suite with Jest
- ESLint configuration for code quality
- Contributing guidelines

### Dependencies
- soap: ^1.0.0 - SOAP client for Node.js
- axios: ^1.6.0 - HTTP client
- xml2js: ^0.6.0 - XML parser
- lodash: ^4.17.21 - Utility functions
- p-limit: ^3.1.0 - Concurrency limiting
- retry: ^0.13.1 - Retry logic

[Unreleased]: https://github.com/rashidazarang/propertyware-adapter/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/rashidazarang/propertyware-adapter/releases/tag/v1.0.0