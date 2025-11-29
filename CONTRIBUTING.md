# Contributing to Smart Queue Token Management System

Thank you for your interest in contributing to this project! This guide will help you get started.

## 🚀 Getting Started

1. **Fork the Repository**
2. **Clone Your Fork**
   ```bash
   git clone https://github.com/your-username/smart-queue-management.git
   cd smart-queue-management
   ```
3. **Install Dependencies**
   ```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   ```

## 📝 Development Workflow

### Creating a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/bug-description
```

### Making Changes

1. Make your changes in the appropriate directory
2. Test your changes locally
3. Ensure code follows existing patterns
4. Add comments for complex logic

### Committing Changes

```bash
git add .
git commit -m "feat: add new feature description"
# or
git commit -m "fix: resolve bug description"
```

**Commit Message Conventions:**
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting)
- `refactor:` - Code refactoring
- `test:` - Adding tests
- `chore:` - Maintenance tasks

### Pushing Changes

```bash
git push origin feature/your-feature-name
```

### Creating a Pull Request

1. Go to the original repository
2. Click "New Pull Request"
3. Select your branch
4. Fill in the PR template
5. Wait for review

## 🧪 Testing

Before submitting a PR, ensure:

- [ ] Code runs without errors
- [ ] All existing features still work
- [ ] New features are tested manually
- [ ] No console errors or warnings
- [ ] Code is properly formatted

## 🎨 Code Style Guidelines

### JavaScript/React

```javascript
// ✅ Good
const handleSubmit = async (e) => {
  e.preventDefault();
  try {
    const response = await api.post('/endpoint', data);
    console.log(response.data);
  } catch (error) {
    console.error('Error:', error);
  }
};

// ❌ Bad
const handleSubmit=async(e)=>{e.preventDefault();
const response=await api.post('/endpoint',data);console.log(response.data);}
```

### Component Structure

```javascript
// Imports
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Component
function MyComponent() {
  // State
  const [data, setData] = useState(null);
  
  // Hooks
  const navigate = useNavigate();
  
  // Handlers
  const handleClick = () => {
    // Logic
  };
  
  // Render
  return (
    <div>
      {/* JSX */}
    </div>
  );
}

export default MyComponent;
```

### CSS/Tailwind

- Use Tailwind utility classes
- Keep classes organized
- Use consistent spacing
- Follow mobile-first approach

## 📁 Project Structure

### Adding a New Page

1. Create component in `client/src/pages/`
2. Add route in `client/src/App.jsx`
3. Link from appropriate dashboard

### Adding a New API Endpoint

1. Create route handler in `server/routes/`
2. Add route to `server/server.js`
3. Update API documentation
4. Add frontend API call in `client/src/utils/api.js`

### Adding a New Model

1. Create model in `server/models/`
2. Import in route files
3. Update database documentation

## 🐛 Reporting Bugs

When reporting bugs, include:

- **Description**: Clear description of the bug
- **Steps to Reproduce**: How to trigger the bug
- **Expected Behavior**: What should happen
- **Actual Behavior**: What actually happens
- **Environment**: OS, browser, Node version
- **Screenshots**: If applicable

## 💡 Suggesting Features

When suggesting features, include:

- **Use Case**: Why is this feature needed?
- **Description**: What should it do?
- **Benefits**: How will it improve the system?
- **Implementation Ideas**: Any technical suggestions

## 🔍 Code Review Process

Your PR will be reviewed for:

1. **Functionality**: Does it work as expected?
2. **Code Quality**: Is it clean and maintainable?
3. **Performance**: Does it impact performance?
4. **Security**: Are there any security concerns?
5. **Documentation**: Is it properly documented?

## 📚 Areas for Contribution

### High Priority

- [ ] Twilio SMS/Email integration
- [ ] Google Maps location tracking
- [ ] Real-time queue updates (WebSocket)
- [ ] Analytics dashboard with charts
- [ ] Report generation (PDF/Excel)

### Medium Priority

- [ ] Unit tests
- [ ] Integration tests
- [ ] Google Translate integration
- [ ] Voice input functionality
- [ ] Doctor performance metrics

### Low Priority

- [ ] UI/UX improvements
- [ ] Mobile app
- [ ] Prescription management
- [ ] Medical history
- [ ] Payment gateway

## 🏆 Recognition

Contributors will be:

- Listed in CONTRIBUTORS.md
- Mentioned in release notes
- Credited in project documentation

## 📞 Getting Help

If you need help:

1. Check existing documentation
2. Search existing issues
3. Ask in discussions
4. Contact maintainers

## ⚖️ Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Focus on the code, not the person
- Help others learn and grow

## 📄 License

By contributing, you agree that your contributions will be licensed under the same license as the project (ISC License).

---

Thank you for contributing to Smart Queue Token Management System! 🎉
