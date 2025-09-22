# Apigee URL Tester

A React-based web application for testing Apigee URLs from Postman collections with basic authentication support.

## 🚀 Live Application

**Access the app**: [https://guptaanu.github.io/apigee-url-tester-public](https://guptaanu.github.io/apigee-url-tester-public)

*Simply open the link above in your browser - no installation required!*
*Last updated: September 22, 2025*

## 📋 Usage Terms

- ✅ **View and Use**: Free to access and use the application
- ❌ **No Forking**: Repository forking is disabled
- ❌ **No Editing**: Code modification prohibited without permission
- 📄 **License**: MIT License - view only

## Features

- **Postman Collection Import**: Load and parse Postman collection JSON files
- **Environment Management**: Individual environment selection per service
- **Bulk Operations**: Execute multiple endpoints simultaneously
- **Authentication Support**: Basic authentication with username/password
- **Advanced Table View**: Sortable columns, status filtering, pagination
- **Modal Editing**: Edit service details in a user-friendly popup interface
- **Search Functionality**: Find services quickly with integrated search
- **Professional UI**: Modern, responsive design with loading indicators

## Getting Started

### For End Users (Recommended)
**Just use the web app**: [https://centurylink.github.io/DS-ApigeeUrlTester](https://centurylink.github.io/DS-ApigeeUrlTester)

No installation needed! Simply:
1. Open the link above
2. Upload your Postman collection JSON file
3. Enter your authentication credentials
4. Start testing your APIs

### For Developers
This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/CenturyLink/DS-ApigeeUrlTester.git
cd DS-ApigeeUrlTester
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The app will open at [http://localhost:3000](http://localhost:3000).

### Usage

1. **Upload Postman Collection**: Click "Choose File" and select your Postman collection JSON file
2. **Configure Services**: The app will automatically parse your collection and display all endpoints
3. **Set Authentication**: Enter username and password for basic authentication
4. **Select Environment**: Choose the appropriate environment for each service individually
5. **Execute Tests**: Use individual "Execute" buttons or bulk operations to test your APIs
6. **View Results**: Check response status, timing, and detailed response data

### Available Scripts

- `npm start` - Runs the app in development mode
- `npm test` - Launches the test runner
- `npm run build` - Builds the app for production
- `npm run eject` - Ejects from Create React App (one-way operation)

## Technical Stack

- **Frontend**: React 18.2
- **Styling**: CSS3 with modern features (gradients, animations, modals)
- **HTTP Client**: Fetch API with CORS support
- **Authentication**: Basic Auth implementation
- **State Management**: React Hooks (useState, useEffect)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is part of CenturyLink's internal tooling.
