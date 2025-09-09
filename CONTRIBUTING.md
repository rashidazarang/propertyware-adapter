# Contributing to PropertyWare Adapter

We love your input! We want to make contributing to PropertyWare Adapter as easy and transparent as possible, whether it's:

- Reporting a bug
- Discussing the current state of the code
- Submitting a fix
- Proposing new features
- Becoming a maintainer

## Development Process

We use GitHub flow, so all code changes happen through pull requests:

1. Fork the repo and create your branch from `main`
2. If you've added code that should be tested, add tests
3. If you've changed APIs, update the documentation
4. Ensure the test suite passes
5. Make sure your code lints
6. Issue that pull request!

## Setting Up Development Environment

```bash
# Clone your fork
git clone https://github.com/your-username/propertyware-adapter.git
cd propertyware-adapter

# Install dependencies
npm install

# Run tests
npm test

# Run linting
npm run lint
```

## Code Style

- Use TypeScript for all new code
- Follow the existing code style (enforced by ESLint)
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Keep functions small and focused

## Testing

- Write unit tests for new functionality
- Ensure all tests pass before submitting PR
- Aim for high code coverage (>80%)
- Mock external API calls in tests

## Commit Messages

- Use the present tense ("Add feature" not "Added feature")
- Use the imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit the first line to 72 characters or less
- Reference issues and pull requests liberally after the first line

Examples:
- `Add batch update support for work orders`
- `Fix rate limiting issue with concurrent requests`
- `Update documentation for lease filters`

## Pull Request Process

1. Update the README.md with details of changes to the interface
2. Update the CHANGELOG.md with your changes
3. The PR will be merged once you have the sign-off of at least one maintainer

## Any contributions you make will be under the MIT License

When you submit code changes, your submissions are understood to be under the same [MIT License](LICENSE) that covers the project.

## Report bugs using GitHub Issues

We use GitHub issues to track public bugs. Report a bug by [opening a new issue](https://github.com/rashidazarang/propertyware-adapter/issues/new).

**Great Bug Reports** tend to have:

- A quick summary and/or background
- Steps to reproduce
  - Be specific!
  - Give sample code if you can
- What you expected would happen
- What actually happens
- Notes (possibly including why you think this might be happening, or stuff you tried that didn't work)

## Feature Requests

We love feature requests! Please open an issue and describe:

- The problem you're trying to solve
- Your proposed solution
- Alternative solutions you've considered

## Questions?

Feel free to open an issue with your question or start a discussion in the [GitHub Discussions](https://github.com/rashidazarang/propertyware-adapter/discussions).

## License

By contributing, you agree that your contributions will be licensed under its MIT License.