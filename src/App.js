/*
 * Apigee URL Tester
 * Copyright (c) 2025 guptaanu
 * Licensed under MIT License
 * 
 * This application is for testing Apigee API endpoints
 * View-only access - Modification prohibited without permission
 */

import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [endpoints, setEndpoints] = useState([]);
  const [response, setResponse] = useState('');
  
  // Authentication modal state variables
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingEndpoint, setPendingEndpoint] = useState(null);
  const [pendingIndex, setPendingIndex] = useState(null);
  const [modalAuthType, setModalAuthType] = useState('basic');
  const [modalUsername, setModalUsername] = useState('');
  const [modalPassword, setModalPassword] = useState('');
  const [modalClientId, setModalClientId] = useState('');
  const [modalClientSecret, setModalClientSecret] = useState('');
  const [modalOauthToken, setModalOauthToken] = useState('');
  const [modalOauthTokenExpiry, setModalOauthTokenExpiry] = useState(null);
  const [modalFetchingToken, setModalFetchingToken] = useState(false);
  
  // Store authentication information for each endpoint
  const [endpointAuthInfo, setEndpointAuthInfo] = useState({});
  
  // Global OAuth token state (shared across all endpoints)
  const [globalOauthToken, setGlobalOauthToken] = useState('');
  const [globalOauthTokenExpiry, setGlobalOauthTokenExpiry] = useState(null);
  const [globalClientId, setGlobalClientId] = useState('');
  const [globalClientSecret, setGlobalClientSecret] = useState('');
  const [globalTokenEnvironment, setGlobalTokenEnvironment] = useState('');

  const [selectedEnvironment, setSelectedEnvironment] = useState('');
  const [endpointFilter, setEndpointFilter] = useState('');
  const [selectAll, setSelectAll] = useState(false);
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'table'
  const [executingEndpoint, setExecutingEndpoint] = useState(null);
  const [individualResults, setIndividualResults] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [tableSearchTerm, setTableSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [newService, setNewService] = useState({
    name: '',
    method: 'GET',
    url: '',
    body: '',
    headers: ''
  });
  // New state variables for enhanced functionality
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [editingIndex, setEditingIndex] = useState(null);
  const [serviceEnvironments, setServiceEnvironments] = useState({});
  const [bulkEnvironment, setBulkEnvironment] = useState('');
  const [originalPostmanCollection, setOriginalPostmanCollection] = useState(null);
  const [bulkExecutionStatus, setBulkExecutionStatus] = useState(new Set());
  const dropdownRef = useRef(null);
  
  // Custom environments state
  const [customEnvironments, setCustomEnvironments] = useState([]);
  const [isAddingEnvironment, setIsAddingEnvironment] = useState(false);
  const [newEnvironmentValue, setNewEnvironmentValue] = useState('');
  const [newEnvironmentLabel, setNewEnvironmentLabel] = useState('');

  // Bulk execution state
  const [isBulkExecuting, setIsBulkExecuting] = useState(false);
  const [bulkExecutionResults, setBulkExecutionResults] = useState({});
  const [executingEndpoints, setExecutingEndpoints] = useState(new Set());

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        // Dropdown closed
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Environment options (predefined)
  const predefinedEnvironments = [
    { label: 'Internal Test1 - api-test1.test.intranet', value: 'api-test1.test.intranet' },
    { label: 'Internal Test2 - api-test2.test.intranet', value: 'api-test2.test.intranet' },
        { label: 'Internal Test4 - api-test4.test.intranet', value: 'api-test4.test.intranet' },

    { label: 'Internal Prod - api.corp.intranet', value: 'api.corp.intranet' },
    { label: 'External Prod - api.lumen.com', value: 'api.lumen.com' },
    { label: 'External Test1 - api-test1.lumen.com', value: 'api-test1.lumen.com' },
    { label: 'External Test2 - api-test2.lumen.com', value: 'api-test2.lumen.com' },
       { label: 'External Test4 - api-test4.lumen.com', value: 'api-test4.lumen.com' },
  ];

  // Combined environments (predefined + custom)
  const environments = [...predefinedEnvironments, ...customEnvironments];

  // Add new custom environment
  const addCustomEnvironment = () => {
    if (!newEnvironmentValue.trim()) {
      alert('Please enter an environment URL/hostname.');
      return;
    }

    // Generate label if not provided
    const label = newEnvironmentLabel.trim() || `Custom - ${newEnvironmentValue}`;
    
    // Check if environment already exists
    const exists = environments.some(env => env.value === newEnvironmentValue.trim());
    if (exists) {
      alert('This environment already exists.');
      return;
    }

    const newEnv = {
      label: label,
      value: newEnvironmentValue.trim(),
      isCustom: true
    };

    setCustomEnvironments(prev => [...prev, newEnv]);
    setNewEnvironmentValue('');
    setNewEnvironmentLabel('');
    setIsAddingEnvironment(false);
    
    // Automatically select the new environment
    setSelectedEnvironment(newEnv.value);
  };

  // Remove custom environment
  const removeCustomEnvironment = (valueToRemove) => {
    setCustomEnvironments(prev => prev.filter(env => env.value !== valueToRemove));
    
    // If the removed environment was selected, clear selection
    if (selectedEnvironment === valueToRemove) {
      setSelectedEnvironment('');
    }
  };

  // Modal OAuth token fetching function
  const fetchModalOAuthToken = async () => {
    // Use modal credentials if provided, otherwise use global saved credentials
    const clientId = modalClientId || globalClientId;
    const clientSecret = modalClientSecret || globalClientSecret;
    
    if (!clientId || !clientSecret) {
      alert('Please enter Client ID and Client Secret for OAuth authentication.');
      return false;
    }

    setModalFetchingToken(true);
    
    try {
      // Get the OAuth token URL based on the service-specific environment or global environment
      const serviceSpecificEnv = pendingIndex !== null ? serviceEnvironments[pendingIndex] : null;
      const baseUrl = serviceSpecificEnv || selectedEnvironment || 'api-test1.test.intranet';
      const tokenUrl = `https://${baseUrl}/oauth/token`;
      
      console.log('OAuth Request Details:');
      console.log('URL:', tokenUrl);
      console.log('Client ID:', clientId);
      console.log('Client Secret:', clientSecret.substring(0, 5) + '...');
      
      const headers = new Headers();
      headers.set('Authorization', 'Basic ' + btoa(`${clientId}:${clientSecret}`));
      headers.set('Content-Type', 'application/x-www-form-urlencoded');
      headers.set('Accept', 'application/json');
      
      // Create form data body (standard OAuth format)
      const formData = new URLSearchParams();
      formData.append('grant_type', 'client_credentials');
      
      console.log('Request Headers:', Array.from(headers.entries()));
      console.log('Request Body:', formData.toString());
      
      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers,
        body: formData.toString(),
        mode: 'cors'
      });
      
      console.log('Response Status:', response.status);
      console.log('Response Headers:', Array.from(response.headers.entries()));
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error Response Body:', errorText);
        throw new Error(`OAuth token request failed: ${response.status} ${response.statusText}\nResponse: ${errorText}`);
      }
      
      const tokenData = await response.json();
      console.log('Token Response:', tokenData);
      
      if (tokenData.access_token) {
        setModalOauthToken(tokenData.access_token);
        
        // Calculate expiry time (if provided)
        let expiryTime = null;
        if (tokenData.expires_in) {
          expiryTime = new Date(Date.now() + (tokenData.expires_in * 1000));
          setModalOauthTokenExpiry(expiryTime);
        }
        
        // Save globally for all endpoints
        setGlobalOauthToken(tokenData.access_token);
        setGlobalOauthTokenExpiry(expiryTime);
        setGlobalClientId(clientId);
        setGlobalClientSecret(clientSecret);
        setGlobalTokenEnvironment(baseUrl);
        
        return true;
      } else {
        throw new Error('No access token received from OAuth server');
      }
      
    } catch (error) {
      console.error('First OAuth attempt failed:', error);
      
      // Try fallback method with query parameters (like your original approach)
      try {
        console.log('Trying fallback method with query parameters...');
        
        // Reconstruct the base URL for fallback
        const serviceSpecificEnv = pendingIndex !== null ? serviceEnvironments[pendingIndex] : null;
        const baseUrl = serviceSpecificEnv || selectedEnvironment || 'api-test1.test.intranet';
        const fallbackUrl = `https://${baseUrl}/oauth/token?grant_type=client_credentials`;
        
        const fallbackResponse = await fetch(fallbackUrl, {
          method: 'POST',
          headers: {
            'Authorization': 'Basic ' + btoa(`${clientId}:${clientSecret}`),
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json'
          },
          mode: 'cors'
        });
        
        console.log('Fallback Response Status:', fallbackResponse.status);
        
        if (fallbackResponse.ok) {
          const fallbackTokenData = await fallbackResponse.json();
          console.log('Fallback Token Response:', fallbackTokenData);
          
          if (fallbackTokenData.access_token) {
            setModalOauthToken(fallbackTokenData.access_token);
            
            let expiryTime = null;
            if (fallbackTokenData.expires_in) {
              expiryTime = new Date(Date.now() + (fallbackTokenData.expires_in * 1000));
              setModalOauthTokenExpiry(expiryTime);
            }
            
            // Save globally for all endpoints (fallback method)
            setGlobalOauthToken(fallbackTokenData.access_token);
            setGlobalOauthTokenExpiry(expiryTime);
            setGlobalClientId(clientId);
            setGlobalClientSecret(clientSecret);
            setGlobalTokenEnvironment(baseUrl);
            
            return true;
          }
        } else {
          const fallbackErrorText = await fallbackResponse.text();
          console.error('Fallback Error Response:', fallbackErrorText);
        }
      } catch (fallbackError) {
        console.error('Fallback method also failed:', fallbackError);
      }
      
      // If both methods fail, show detailed error
      alert(`OAuth token fetch failed: ${error.message}\n\nPlease check:\n1. Client ID and Secret are correct\n2. Environment URL is accessible\n3. CORS is enabled on the server\n4. Check browser console for detailed logs`);
      setModalOauthToken('');
      setModalOauthTokenExpiry(null);
      // Clear global token as well on failure
      setGlobalOauthToken('');
      setGlobalOauthTokenExpiry(null);
      return false;
    } finally {
      setModalFetchingToken(false);
    }
  };

  // Check if modal OAuth token is expired
  const isModalTokenExpired = () => {
    if (!globalOauthToken || !globalOauthTokenExpiry) return true;
    return new Date() >= globalOauthTokenExpiry;
  };

  // Show authentication modal for endpoint execution
  const showAuthenticationModal = (endpoint, index) => {
    setPendingEndpoint(endpoint);
    setPendingIndex(index);
    setShowAuthModal(true);
    
    // Load existing authentication info for this endpoint if it exists
    const existingAuth = endpointAuthInfo[index];
    if (existingAuth) {
      setModalAuthType(existingAuth.authType || 'basic');
      setModalUsername(existingAuth.username || '');
      setModalPassword(existingAuth.password || '');
    } else {
      // Reset modal state for new endpoint
      setModalAuthType('basic');
      setModalUsername('');
      setModalPassword('');
    }
    
    // Always load global OAuth credentials
    setModalClientId(globalClientId);
    setModalClientSecret(globalClientSecret);
    setModalOauthToken(globalOauthToken);
    setModalOauthTokenExpiry(globalOauthTokenExpiry);
    setModalFetchingToken(false);
  };

  // Close authentication modal
  const closeAuthModal = () => {
    setShowAuthModal(false);
    setPendingEndpoint(null);
    setPendingIndex(null);
    setModalAuthType('basic');
    setModalUsername('');
    setModalPassword('');
    // Don't clear global OAuth credentials and tokens - they persist across modals
    setModalClientId('');
    setModalClientSecret('');
    setModalOauthToken('');
    setModalOauthTokenExpiry(null);
    setModalFetchingToken(false);
  };

  // Save authentication info for an endpoint
  const saveEndpointAuthInfo = (index, authData) => {
    setEndpointAuthInfo(prev => ({
      ...prev,
      [index]: {
        ...authData,
        lastUpdated: new Date().toISOString()
      }
    }));
  };

  // Execute endpoint with selected authentication
  const executeWithAuth = async () => {
    if (!pendingEndpoint) return;

    // Check if this is bulk execution
    if (pendingEndpoint.isBulk) {
      await executeBulkWithAuth();
      return;
    }

    // Individual endpoint execution (existing logic)
    if (pendingIndex === null) return;

    // Validate authentication based on type
    if (modalAuthType === 'basic') {
      if (!modalUsername || !modalPassword) {
        alert('Please enter username and password.');
        return;
      }
      // Save basic auth info for this endpoint only
      saveEndpointAuthInfo(pendingIndex, {
        authType: modalAuthType,
        username: modalUsername,
        password: modalPassword
      });
    } else if (modalAuthType === 'oauth') {
      if (!modalOauthToken || isModalTokenExpired()) {
        alert('OAuth token is missing or expired. Please fetch a new token first.');
        return;
      }
      // OAuth info is already saved globally, just save the auth type preference
      saveEndpointAuthInfo(pendingIndex, {
        authType: modalAuthType
      });
    }

    // Close modal and execute endpoint
    setShowAuthModal(false);
    await runIndividualEndpointWithAuth(pendingEndpoint, pendingIndex, {
      authType: modalAuthType,
      username: modalUsername,
      password: modalPassword,
      oauthToken: modalOauthToken
    });
    
    // Reset modal state
    closeAuthModal();
  };

  // Parse Postman JSON and extract URLs
  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      
      // Store original collection for updates
      setOriginalPostmanCollection(json);
      
      const items = json.item || [];
      
      const urls = items
        .filter(i => i.request && i.request.url && i.request.url.raw)
        .map(i => ({
          name: i.name,
          url: i.request.url.raw,
          originalUrl: i.request.url.raw, // Keep original URL
          method: i.request.method,
          body: i.request.body?.raw || null,
          auth: i.request.auth || null,
          headers: i.request.header || []
        }));
      
      setEndpoints(urls);
      setResponse('');
      setEndpointFilter('');
      setSelectAll(false);
      setIndividualResults({});
      setViewMode('cards');
      setShowAddForm(false);
      setTableSearchTerm('');
      setStatusFilter('all');
      setSortConfig({ key: null, direction: 'asc' });
      setCurrentPage(1);
      setShowModal(false);
      setModalData(null);
      setNewService({
        name: '',
        method: 'GET',
        url: '',
        body: '',
        headers: ''
      });
      // Reset new state variables
      setSelectedRows(new Set());
      setShowEditModal(false);
      setEditFormData({});
      setEditingIndex(null);
      setServiceEnvironments({});
      setBulkEnvironment('');
      setBulkExecutionStatus(new Set());
      
      // Auto-detect and set default environment based on most common host
      const hosts = urls.map(url => {
        try {
          const urlObj = new URL(url.url);
          return urlObj.hostname;
        } catch {
          return '';
        }
      }).filter(host => host);
      
      const hostCounts = {};
      hosts.forEach(host => {
        hostCounts[host] = (hostCounts[host] || 0) + 1;
      });
      
      const mostCommonHost = Object.keys(hostCounts).reduce((a, b) => 
        hostCounts[a] > hostCounts[b] ? a : b, '');
      
      if (mostCommonHost) {
        setSelectedEnvironment(mostCommonHost);
      }
      
    } catch (error) {
      setResponse('Error parsing JSON file: ' + error.message);
    }
  };

  // Run individual endpoint from table with authentication parameters
  const runIndividualEndpointWithAuth = async (endpoint, index, authConfig) => {
    setExecutingEndpoint(index);
    setExecutingEndpoints(prev => new Set([...prev, index]));
    
    // Set initial "In Progress" status
    setIndividualResults(prev => ({
      ...prev,
      [index]: {
        status: 'IN_PROGRESS',
        statusText: 'In Progress',
        data: 'Executing request...',
        success: null,
        timestamp: new Date().toLocaleTimeString(),
        isInProgress: true
      }
    }));
    
    try {
      const headers = new Headers();
      
      // Add authentication based on type
      if (authConfig.authType === 'basic') {
        headers.set('Authorization', 'Basic ' + btoa(`${authConfig.username}:${authConfig.password}`));
      } else if (authConfig.authType === 'oauth') {
        headers.set('Authorization', 'Bearer ' + authConfig.oauthToken);
      }
      
      // Add content type for requests with body
      if (endpoint.body && (endpoint.method === 'POST' || endpoint.method === 'PUT')) {
        headers.set('Content-Type', 'application/json');
      }
      
      // Add any additional headers from Postman
      if (endpoint.headers && endpoint.headers.length > 0) {
        endpoint.headers.forEach(header => {
          if (header.key && header.value && !header.disabled) {
            headers.set(header.key, header.value);
            console.log(`Setting header: ${header.key} = ${header.value}`);
          }
        });
      }
      
      // Log all headers being sent
      const headersArray = Array.from(headers.entries());
      console.log('All headers being sent:', headersArray);
      console.log('Total headers count:', headersArray.length);
      
      // Check for common authentication headers
      const authHeaders = headersArray.filter(([key]) => 
        key.toLowerCase().includes('auth') || 
        key.toLowerCase().includes('token') || 
        key.toLowerCase().includes('key')
      );
      console.log('Authentication-related headers:', authHeaders);
      
      const options = {
        method: endpoint.method,
        headers,
        mode: 'cors'
      };
      
      // Add body for POST/PUT requests
      if (endpoint.body && (endpoint.method === 'POST' || endpoint.method === 'PUT')) {
        options.body = endpoint.body;
      }
      
      const res = await fetch(endpoint.url, options);
      const contentType = res.headers.get('content-type');
      
      let data;
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
        data = JSON.stringify(data, null, 2);
      } else {
        data = await res.text();
      }
      
      const result = {
        status: res.status,
        statusText: res.statusText,
        data: data,
        success: res.ok,
        timestamp: new Date().toLocaleTimeString(),
        isInProgress: false
      };
      
      setIndividualResults(prev => ({
        ...prev,
        [index]: result
      }));
      
    } catch (err) {
      console.error('Request failed:', err);
      console.log('Endpoint that failed:', endpoint);
      const result = {
        status: 'ERROR',
        statusText: err.message,
        data: 'Failed to connect: ' + err.message,
        success: false,
        timestamp: new Date().toLocaleTimeString(),
        isInProgress: false
      };
      
      setIndividualResults(prev => ({
        ...prev,
        [index]: result
      }));
    } finally {
      setExecutingEndpoint(null);
      setExecutingEndpoints(prev => {
        const newSet = new Set(prev);
        newSet.delete(index);
        return newSet;
      });
    }
  };

  // Add new service
  const handleAddService = () => {
    if (!newService.name || !newService.url) {
      alert('Please provide at least service name and URL.');
      return;
    }

    try {
      // Validate URL
      new URL(newService.url);
      
      // Parse headers if provided
      let parsedHeaders = [];
      if (newService.headers) {
        try {
          // Try to parse as JSON first
          const headersObj = JSON.parse(newService.headers);
          parsedHeaders = Object.entries(headersObj).map(([key, value]) => ({
            key,
            value,
            disabled: false
          }));
        } catch {
          // If not JSON, try to parse as key:value lines
          parsedHeaders = newService.headers
            .split('\n')
            .filter(line => line.trim())
            .map(line => {
              const [key, ...valueParts] = line.split(':');
              return {
                key: key?.trim(),
                value: valueParts.join(':').trim(),
                disabled: false
              };
            })
            .filter(header => header.key && header.value);
        }
      }

      // Update URL with selected environment if one is chosen
      let finalUrl = newService.url;
      if (selectedEnvironment) {
        try {
          const urlObj = new URL(newService.url);
          urlObj.hostname = selectedEnvironment;
          finalUrl = urlObj.toString();
        } catch {
          // Keep original URL if parsing fails
        }
      }

      const newEndpoint = {
        name: newService.name,
        url: finalUrl,
        originalUrl: newService.url,
        method: newService.method,
        body: newService.body || null,
        auth: null,
        headers: parsedHeaders
      };

      const updatedEndpoints = [...endpoints, newEndpoint];
      setEndpoints(updatedEndpoints);
      
      // Reset form
      setNewService({
        name: '',
        method: 'GET',
        url: '',
        body: '',
        headers: ''
      });
      setShowAddForm(false);
      
    } catch (error) {
      alert('Invalid URL format. Please enter a valid URL.');
    }
  };

  // Cancel adding service
  const handleCancelAdd = () => {
    setNewService({
      name: '',
      method: 'GET',
      url: '',
      body: '',
      headers: ''
    });
    setShowAddForm(false);
  };

  // Filter endpoints based on table search
  const filteredTableEndpoints = endpoints.filter(endpoint => {
    if (!tableSearchTerm) return true;
    const searchLower = tableSearchTerm.toLowerCase();
    return (
      endpoint.name.toLowerCase().includes(searchLower) ||
      endpoint.method.toLowerCase().includes(searchLower) ||
      endpoint.url.toLowerCase().includes(searchLower)
    );
  });

  // Apply status filter
  const statusFilteredEndpoints = filteredTableEndpoints.filter(endpoint => {
    if (statusFilter === 'all') return true;
    
    const originalIndex = endpoints.findIndex(ep => 
      ep.name === endpoint.name && ep.url === endpoint.url && ep.method === endpoint.method
    );
    const result = individualResults[originalIndex];
    
    if (statusFilter === 'success') return result && result.success && !result.isInProgress;
    if (statusFilter === 'failure') return result && !result.success && !result.isInProgress;
    if (statusFilter === 'pending') return !result;
    if (statusFilter === 'in-progress') return result && result.isInProgress;
    
    return true;
  });

  // Sort endpoints
  const sortedEndpoints = React.useMemo(() => {
    if (!sortConfig.key) return statusFilteredEndpoints;

    return [...statusFilteredEndpoints].sort((a, b) => {
      let aValue, bValue;

      if (sortConfig.key === 'name') {
        aValue = a.name;
        bValue = b.name;
      } else if (sortConfig.key === 'method') {
        aValue = a.method;
        bValue = b.method;
      } else if (sortConfig.key === 'url') {
        aValue = a.url;
        bValue = b.url;
      } else if (sortConfig.key === 'status') {
        const aIndex = endpoints.findIndex(ep => ep.name === a.name && ep.url === a.url && ep.method === a.method);
        const bIndex = endpoints.findIndex(ep => ep.name === b.name && ep.url === b.url && ep.method === b.method);
        const aResult = individualResults[aIndex];
        const bResult = individualResults[bIndex];
        
        aValue = aResult ? (aResult.isInProgress ? 'in-progress' : (aResult.success ? 'success' : 'failure')) : 'pending';
        bValue = bResult ? (bResult.isInProgress ? 'in-progress' : (bResult.success ? 'success' : 'failure')) : 'pending';
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [statusFilteredEndpoints, sortConfig, individualResults, endpoints]);

  // Pagination
  const totalPages = Math.ceil(sortedEndpoints.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedEndpoints = sortedEndpoints.slice(startIndex, startIndex + pageSize);

  // Handle sorting
  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1); // Reset to first page when sorting
  };

  // Get sort indicator
  const getSortIndicator = (key) => {
    if (sortConfig.key !== key) return 'none';
    return sortConfig.direction;
  };

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // Handle page size change
  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setCurrentPage(1);
  };

  // Show modal with request/response details
  const showDetailsModal = (endpoint, result) => {
    setModalData({ endpoint, result });
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    setShowModal(false);
    setModalData(null);
  };

  // Get status counts
  const getStatusCounts = () => {
    const total = endpoints.length;
    let success = 0;
    let failure = 0;
    let pending = 0;
    let inProgress = 0;

    endpoints.forEach((_, index) => {
      const result = individualResults[index];
      if (result) {
        if (result.isInProgress) {
          inProgress++;
        } else if (result.success) {
          success++;
        } else {
          failure++;
        }
      } else {
        pending++;
      }
    });

    return { total, success, failure, pending, inProgress };
  };

  const statusCounts = getStatusCounts();

  // New functions for enhanced functionality

  // Handle bulk select all from search
  const handleBulkSelectAll = () => {
    const filteredIndices = filteredEndpoints.map(endpoint => 
      endpoints.findIndex(ep => 
        ep.name === endpoint.name && ep.url === endpoint.url && ep.method === endpoint.method
      )
    );
    setSelectedRows(new Set(filteredIndices));
  };

  // Handle individual row selection
  const handleRowSelect = (index, checked) => {
    const newSelected = new Set(selectedRows);
    if (checked) {
      newSelected.add(index);
    } else {
      newSelected.delete(index);
    }
    setSelectedRows(newSelected);
  };

  // Handle select all checkbox
  const handleSelectAllRows = (checked) => {
    if (checked) {
      const allIndices = statusFilteredEndpoints.map(endpoint => 
        endpoints.findIndex(ep => 
          ep.name === endpoint.name && ep.url === endpoint.url && ep.method === endpoint.method
        )
      );
      setSelectedRows(new Set(allIndices));
    } else {
      setSelectedRows(new Set());
    }
  };

  // Handle environment change for individual service
  const handleServiceEnvironmentChange = (index, environment) => {
    setServiceEnvironments(prev => ({
      ...prev,
      [index]: environment
    }));

    // Update the endpoint URL
    const endpoint = endpoints[index];
    try {
      const urlObj = new URL(endpoint.originalUrl);
      urlObj.hostname = environment;
      const newUrl = urlObj.toString();
      
      setEndpoints(prev => prev.map((ep, i) => 
        i === index ? { ...ep, url: newUrl } : ep
      ));
    } catch {
      // Keep original if URL parsing fails
    }
  };

  // Bulk operations
  const handleBulkEnvironmentChange = () => {
    if (!bulkEnvironment || selectedRows.size === 0) return;

    selectedRows.forEach(index => {
      handleServiceEnvironmentChange(index, bulkEnvironment);
    });
  };

  // Show authentication modal for bulk execution
  const showBulkAuthenticationModal = () => {
    if (selectedRows.size === 0) {
      alert('Please select at least one service to execute.');
      return;
    }

    // Set pending for bulk execution (use -1 as indicator for bulk)
    setPendingEndpoint({ isBulk: true, selectedServices: Array.from(selectedRows) });
    setPendingIndex(-1); // Special index for bulk execution
    setShowAuthModal(true);
    
    // Reset modal state for bulk execution
    setModalAuthType('basic');
    setModalUsername('');
    setModalPassword('');
    
    // Load global OAuth credentials
    setModalClientId(globalClientId);
    setModalClientSecret(globalClientSecret);
    setModalOauthToken(globalOauthToken);
    setModalOauthTokenExpiry(globalOauthTokenExpiry);
    setModalFetchingToken(false);
  };

  // Execute multiple selected endpoints with authentication
  const executeBulkWithAuth = async () => {
    if (!pendingEndpoint || !pendingEndpoint.isBulk) return;

    // Validate authentication based on type
    if (modalAuthType === 'basic') {
      if (!modalUsername || !modalPassword) {
        alert('Please enter username and password.');
        return;
      }
    } else if (modalAuthType === 'oauth') {
      if (!modalOauthToken || isModalTokenExpired()) {
        alert('OAuth token is missing or expired. Please fetch a new token first.');
        return;
      }
    }

    // Close modal and start bulk execution
    setShowAuthModal(false);
    setIsBulkExecuting(true);
    setBulkExecutionResults({});

    const authConfig = {
      authType: modalAuthType,
      username: modalUsername,
      password: modalPassword,
      oauthToken: modalOauthToken
    };

    // Execute all selected endpoints in parallel
    const selectedIndices = Array.from(selectedRows);
    
    // Set all selected endpoints to "In Progress" status immediately
    setExecutingEndpoints(new Set(selectedIndices));
    selectedIndices.forEach(index => {
      setIndividualResults(prev => ({
        ...prev,
        [index]: {
          status: 'IN_PROGRESS',
          statusText: 'In Progress',
          data: 'Executing request...',
          success: null,
          timestamp: new Date().toLocaleTimeString(),
          isInProgress: true
        }
      }));
    });
    
    try {
      // Create an array of promises for parallel execution
      const executionPromises = selectedIndices.map(async (index) => {
        const endpoint = endpoints[index];
        if (endpoint) {
          try {
            // Save auth info for each endpoint
            saveEndpointAuthInfo(index, {
              authType: modalAuthType,
              username: modalUsername,
              password: modalPassword
            });
            
            // Execute the endpoint and return the result with index
            await runIndividualEndpointWithAuth(endpoint, index, authConfig);
            return { index, success: true };
          } catch (error) {
            console.error(`Failed to execute endpoint ${index}:`, error);
            
            // Set error result for failed endpoint
            setIndividualResults(prev => ({
              ...prev,
              [index]: {
                status: 'ERROR',
                statusText: error.message,
                data: 'Failed to connect: ' + error.message,
                success: false,
                timestamp: new Date().toLocaleTimeString(),
                isInProgress: false
              }
            }));
            
            return { index, success: false, error: error.message };
          }
        }
        return { index, success: false, error: 'Endpoint not found' };
      });

      // Wait for all parallel executions to complete
      const results = await Promise.all(executionPromises);
      
      // Log results summary
      const successCount = results.filter(r => r.success).length;
      const failureCount = results.length - successCount;
      
      console.log(`Bulk execution completed: ${successCount} successful, ${failureCount} failed`);
      
      // Optionally show a summary notification
      if (results.length > 1) {
        const message = `Bulk execution completed!\n✅ Success: ${successCount}\n❌ Failed: ${failureCount}`;
        // Use a non-blocking notification instead of alert for better UX
        console.log(message);
      }
      
    } catch (error) {
      console.error('Bulk execution failed:', error);
    } finally {
      // Clear all executing states
      setExecutingEndpoints(new Set());
    }

    setIsBulkExecuting(false);
    
    // Reset modal state
    closeAuthModal();
  };

  // Function to update Postman collection when endpoints change
  const updatePostmanCollection = (updatedEndpoints) => {
    if (!originalPostmanCollection) return;

    const updatedCollection = { ...originalPostmanCollection };
    updatedCollection.item = updatedEndpoints.map(endpoint => ({
      name: endpoint.name,
      request: {
        method: endpoint.method,
        header: endpoint.headers || [],
        body: endpoint.body ? { mode: 'raw', raw: endpoint.body } : undefined,
        url: {
          raw: endpoint.originalUrl,
          protocol: endpoint.originalUrl.split('://')[0],
          host: endpoint.originalUrl.split('://')[1]?.split('/')[0]?.split('.') || [],
          path: endpoint.originalUrl.split('://')[1]?.split('/').slice(1) || []
        },
        auth: endpoint.auth
      }
    }));

    return updatedCollection;
  };

  // Function to download updated Postman collection
  const downloadUpdatedCollection = () => {
    if (!originalPostmanCollection) {
      alert('No Postman collection loaded to update.');
      return;
    }

    const updatedCollection = updatePostmanCollection(endpoints);
    const dataStr = JSON.stringify(updatedCollection, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);

    const exportFileDefaultName = `${updatedCollection.info?.name || 'updated-collection'}.postman_collection.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Edit modal functions
  const startEdit = (index) => {
    const endpoint = endpoints[index];
    setEditingIndex(index);
    setEditFormData({
      name: endpoint.name,
      method: endpoint.method,
      url: endpoint.originalUrl,
      body: endpoint.body || '',
      headers: endpoint.headers ? JSON.stringify(endpoint.headers, null, 2) : ''
    });
    setShowEditModal(true);
  };

  const cancelEdit = () => {
    setShowEditModal(false);
    setEditingIndex(null);
    setEditFormData({});
  };

  const saveEdit = () => {
    if (!editFormData.name || !editFormData.url) {
      alert('Please provide at least service name and URL.');
      return;
    }

    try {
      // Validate URL
      new URL(editFormData.url);
      
      // Parse headers if provided
      let parsedHeaders = [];
      if (editFormData.headers) {
        try {
          parsedHeaders = JSON.parse(editFormData.headers);
        } catch {
          alert('Invalid JSON format for headers.');
          return;
        }
      }

      // Update the endpoint
      const updatedEndpoints = endpoints.map((ep, i) => {
        if (i === editingIndex) {
          // Apply current environment to new URL
          let finalUrl = editFormData.url;
          const currentEnv = serviceEnvironments[i] || selectedEnvironment;
          if (currentEnv) {
            try {
              const urlObj = new URL(editFormData.url);
              urlObj.hostname = currentEnv;
              finalUrl = urlObj.toString();
            } catch {
              // Keep original URL if parsing fails
            }
          }

          return {
            ...ep,
            name: editFormData.name,
            method: editFormData.method,
            url: finalUrl,
            originalUrl: editFormData.url,
            body: editFormData.body || null,
            headers: parsedHeaders
          };
        }
        return ep;
      });

      setEndpoints(updatedEndpoints);

      setShowEditModal(false);
      setEditingIndex(null);
      setEditFormData({});
      
    } catch (error) {
      alert('Invalid URL format. Please enter a valid URL.');
    }
  };

  // Filter endpoints based on search input
  const filteredEndpoints = endpoints.filter(endpoint => {
    const searchText = endpointFilter.toLowerCase();
    return (
      endpoint.name.toLowerCase().includes(searchText) ||
      endpoint.method.toLowerCase().includes(searchText) ||
      endpoint.url.toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="App" style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      <div className="app-header">
        <h1>Apigee URL Tester</h1>
        <p>Upload your Postman collection JSON file to test API endpoints</p>
      </div>
      
      <div className="section">
        <h2>1. Upload Postman Collection</h2>
        <input 
          type="file" 
          accept=".json" 
          onChange={handleFile}
          style={{ padding: '10px', fontSize: '16px' }}
        />
      </div>
      
      {endpoints.length > 0 && (
        <>
          <div className="section">
            <h2>2. API Services</h2>
            <p style={{ color: '#6c757d', marginBottom: '20px' }}>
              📝 <strong>Note:</strong> When you click the execute button for any service, you'll be prompted to choose your authentication method (Basic Auth or OAuth) for that specific request.
            </p>
            
            {/* Main Environment Selector */}
            <div style={{ 
              marginBottom: '20px', 
              padding: '15px', 
              background: '#f8f9fa', 
              borderRadius: '8px', 
              border: '1px solid #dee2e6',
              display: 'flex',
              alignItems: 'center',
              gap: '15px'
            }}>
              <label style={{ fontWeight: 'bold', color: '#495057', minWidth: 'fit-content' }}>
                🌐 Default Environment:
              </label>
              <div className="environment-dropdown-container" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <select
                  value={selectedEnvironment}
                  onChange={(e) => setSelectedEnvironment(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    fontSize: '14px',
                    borderRadius: '4px',
                    border: '1px solid #ced4da',
                    background: 'white',
                    minWidth: '250px'
                  }}
                >
                  <option value="">Select Default Environment</option>
                  {environments.map(env => (
                    <option key={env.value} value={env.value}>
                      {env.label}
                      {env.isCustom && ' ✏️'}
                    </option>
                  ))}
                </select>
                <button 
                  className="add-environment-btn"
                  onClick={() => setIsAddingEnvironment(true)}
                  title="Add Custom Environment"
                  style={{
                    padding: '8px 10px',
                    fontSize: '14px',
                    background: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  ➕
                </button>
                {customEnvironments.some(env => env.value === selectedEnvironment) && (
                  <button
                    onClick={() => removeCustomEnvironment(selectedEnvironment)}
                    title="Remove Custom Environment"
                    className="remove-custom-env-btn"
                    style={{
                      padding: '6px 8px',
                      fontSize: '12px',
                      background: '#dc3545',
                      color: 'white',
                      border: 'none',
                      borderRadius: '3px',
                      cursor: 'pointer'
                    }}
                  >
                    ❌
                  </button>
                )}
              </div>
              <small style={{ color: '#6c757d', fontSize: '12px', fontStyle: 'italic' }}>
                This environment will be used as default for all services unless overridden individually
              </small>
            </div>
          </div>
        </>
      )}
      
      {/* Response Section */}
      {response && (
        <div className="section">
          <h2>Response</h2>
          <pre style={{ 
            background: '#f8f9fa', 
            padding: '15px', 
            borderRadius: '4px', 
            border: '1px solid #dee2e6',
            fontSize: '14px',
            maxHeight: '400px',
            overflow: 'auto'
          }}>
            {response}
          </pre>
        </div>
      )}
      
      {/* Table Section */}
      {endpoints.length > 0 && (
        <div className="section">
          <h2>3. Test API Services</h2>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3>Services Overview</h3>
            <div className="table-view-toggle">
              <button
                className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                📊 Table
              </button>
              <button
                className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
                onClick={() => setViewMode('cards')}
              >
                🃏 Cards
              </button>
            </div>
          </div>

          {viewMode === 'table' ? (
            <div className="services-table-container">
              <div className="table-controls">
                <div className="search-filters">
                  <div className="search-container">
                    <div className="search-with-actions">
                      <input
                        type="text"
                        placeholder="🔍 Search services by name, method, or URL..."
                        value={tableSearchTerm}
                        onChange={(e) => setTableSearchTerm(e.target.value)}
                        className="table-search-input"
                      />
                      <button 
                        className="bulk-select-btn"
                        onClick={handleBulkSelectAll}
                        disabled={filteredTableEndpoints.length === 0}
                      >
                        Select All
                      </button>
                    </div>
                  </div>
                  <div className="status-filter-container">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="status-filter-select"
                    >
                      <option value="all">All Status</option>
                      <option value="success">✅ Success</option>
                      <option value="failure">❌ Failure</option>
                      <option value="in-progress">🔄 In Progress</option>
                      <option value="pending">⏳ Pending</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button 
                    className="btn-add-service"
                    onClick={() => setShowAddForm(!showAddForm)}
                  >
                    ➕ Add New Service
                  </button>
                  {originalPostmanCollection && (
                    <button 
                      className="btn-add-service"
                      onClick={downloadUpdatedCollection}
                      style={{ background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)' }}
                    >
                      📥 Download Updated Collection
                    </button>
                  )}
                </div>
              </div>

              {/* Bulk Operations Bar */}
              <div className={`bulk-operations-bar ${selectedRows.size > 0 ? 'active' : ''}`}>
                <div className="bulk-info">
                  {selectedRows.size} service(s) selected
                </div>
                <div className="bulk-actions">
                  <label>Environment:</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <select
                      value={bulkEnvironment}
                      onChange={(e) => setBulkEnvironment(e.target.value)}
                      className="bulk-env-selector"
                    >
                      <option value="">Select Environment</option>
                      {environments.map(env => (
                        <option key={env.value} value={env.value}>
                          {env.label}
                          {env.isCustom && ' ✏️'}
                        </option>
                      ))}
                    </select>
                    <button 
                      className="add-env-btn"
                      onClick={() => setIsAddingEnvironment(true)}
                      title="Add Custom Environment"
                      style={{
                        padding: '6px 8px',
                        fontSize: '12px',
                        background: '#17a2b8',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                      }}
                    >
                      ➕
                    </button>
                  </div>
                  <button 
                    className="bulk-action-btn"
                    onClick={handleBulkEnvironmentChange}
                    disabled={!bulkEnvironment}
                  >
                    Apply Environment
                  </button>
                  <button 
                    className="bulk-execute-btn"
                    onClick={showBulkAuthenticationModal}
                    disabled={selectedRows.size === 0 || isBulkExecuting}
                    style={{
                      padding: '8px 15px',
                      fontSize: '14px',
                      fontWeight: '600',
                      background: isBulkExecuting 
                        ? 'linear-gradient(135deg, #6c757d 0%, #495057 100%)'
                        : 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: isBulkExecuting ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {isBulkExecuting ? (
                      <>
                        <span className="spinner" style={{
                          display: 'inline-block',
                          width: '12px',
                          height: '12px',
                          border: '2px solid #ffffff40',
                          borderTop: '2px solid #ffffff',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite'
                        }}></span>
                        Executing...
                      </>
                    ) : (
                      <>
                        🚀 Execute Selected
                      </>
                    )}
                  </button>
                  <button 
                    className="deselect-btn"
                    onClick={() => setSelectedRows(new Set())}
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              {/* Status Counts */}
              <div className="table-controls">
                <div className="status-counts">
                  <span className="count-badge total">Total: {statusCounts.total}</span>
                  <span className="count-badge success">Success: {statusCounts.success}</span>
                  <span className="count-badge failure">Failure: {statusCounts.failure}</span>
                  <span className="count-badge pending">Pending: {statusCounts.pending}</span>
                </div>
              </div>

              <div className={`add-service-form ${showAddForm ? 'active' : ''}`}>
                <h4 style={{ margin: '0 0 15px 0', color: '#495057' }}>Add New Service</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label>Service Name *</label>
                    <input
                      type="text"
                      value={newService.name}
                      onChange={(e) => setNewService(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Get User Profile"
                    />
                  </div>
                  <div className="form-group">
                    <label>HTTP Method</label>
                    <select
                      value={newService.method}
                      onChange={(e) => setNewService(prev => ({ ...prev, method: e.target.value }))}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="DELETE">DELETE</option>
                      <option value="PATCH">PATCH</option>
                      <option value="OPTIONS">OPTIONS</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>URL *</label>
                    <input
                      type="text"
                      value={newService.url}
                      onChange={(e) => setNewService(prev => ({ ...prev, url: e.target.value }))}
                      placeholder="https://api.example.com/endpoint"
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Request Body (JSON)</label>
                    <textarea
                      value={newService.body}
                      onChange={(e) => setNewService(prev => ({ ...prev, body: e.target.value }))}
                      placeholder='{"key": "value"}'
                    />
                  </div>
                  <div className="form-group">
                    <label>Headers (JSON or key:value lines)</label>
                    <textarea
                      value={newService.headers}
                      onChange={(e) => setNewService(prev => ({ ...prev, headers: e.target.value }))}
                      placeholder='{"Content-Type": "application/json"} or Content-Type: application/json'
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button className="btn-cancel" onClick={handleCancelAdd}>
                    Cancel
                  </button>
                  <button className="btn-save" onClick={handleAddService}>
                    Add Service
                  </button>
                </div>
              </div>

              {paginatedEndpoints.length > 0 ? (
                <table className="services-table">
                  <thead>
                    <tr>
                      <th className="select-all-header">
                        <input
                          type="checkbox"
                          checked={selectedRows.size > 0 && selectedRows.size === statusFilteredEndpoints.length}
                          onChange={(e) => handleSelectAllRows(e.target.checked)}
                          className="row-selector"
                        />
                      </th>
                      <th 
                        className="sortable-header" 
                        onClick={() => handleSort('name')}
                      >
                        Service Name
                        <span className={`sort-indicator ${getSortIndicator('name')}`}></span>
                      </th>
                      <th 
                        className="sortable-header" 
                        onClick={() => handleSort('method')}
                      >
                        Method
                        <span className={`sort-indicator ${getSortIndicator('method')}`}></span>
                      </th>
                      <th 
                        className="sortable-header" 
                        onClick={() => handleSort('url')}
                      >
                        URL
                        <span className={`sort-indicator ${getSortIndicator('url')}`}></span>
                      </th>
                      <th>Environment</th>
                      <th>Headers</th>
                      <th>Request Body</th>
                      <th>Response</th>
                      <th 
                        className="sortable-header" 
                        onClick={() => handleSort('status')}
                      >
                        Status
                        <span className={`sort-indicator ${getSortIndicator('status')}`}></span>
                      </th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedEndpoints.map((endpoint, index) => {
                      // Find the original index in the full endpoints array
                      const originalIndex = endpoints.findIndex(ep => 
                        ep.name === endpoint.name && ep.url === endpoint.url && ep.method === endpoint.method
                      );
                      const result = individualResults[originalIndex];
                      const isExecuting = executingEndpoint === originalIndex;
                      const isBulkExecuting = bulkExecutionStatus.has(originalIndex);
                      const isSelected = selectedRows.has(originalIndex);
                      const currentEnv = serviceEnvironments[originalIndex] || selectedEnvironment;
                      
                      return (
                        <tr 
                          key={originalIndex} 
                          className={result ? (result.success ? 'executed-success' : 'executed-failure') : ''}
                        >
                          {/* Selection checkbox */}
                          <td className="service-select-cell">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => handleRowSelect(originalIndex, e.target.checked)}
                              className="row-selector"
                            />
                          </td>

                          {/* Service Name */}
                          <td className="service-name-cell">
                            {endpoint.name}
                          </td>

                          {/* Method */}
                          <td className="service-method-cell">
                            <span className={`service-method method-${endpoint.method}`}>
                              {endpoint.method}
                            </span>
                          </td>

                          {/* URL */}
                          <td className="service-url-cell">
                            {endpoint.url}
                          </td>

                          {/* Environment Selector */}
                          <td className="service-env-cell">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <select
                                value={currentEnv || ''}
                                onChange={(e) => handleServiceEnvironmentChange(originalIndex, e.target.value)}
                                className="env-select"
                              >
                                <option value="">Default</option>
                                {environments.map(env => (
                                  <option key={env.value} value={env.value}>
                                    {env.label.replace(' - ', '\n')}
                                    {env.isCustom && ' ✏️'}
                                  </option>
                                ))}
                              </select>
                              {customEnvironments.some(env => env.value === currentEnv) && (
                                <button
                                  onClick={() => removeCustomEnvironment(currentEnv)}
                                  title="Remove Custom Environment"
                                  style={{
                                    padding: '2px 4px',
                                    fontSize: '10px',
                                    background: '#dc3545',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '2px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  🗑️
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Headers */}
                          <td className="service-headers-cell">
                            {endpoint.headers && endpoint.headers.length > 0 ? (
                              <div className="headers-preview">
                                {endpoint.headers.map((header, idx) => (
                                  <div key={idx} className="header-item">
                                    <strong>{header.key}:</strong> {header.value.length > 20 ? header.value.substring(0, 20) + '...' : header.value}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span style={{ color: '#999', fontStyle: 'italic' }}>No headers</span>
                            )}
                          </td>

                          {/* Request Body */}
                          <td className={`service-request-cell ${endpoint.body ? 'clickable-cell' : ''}`}
                              onClick={() => endpoint.body && showDetailsModal(endpoint, result)}>
                            {endpoint.body ? (
                              <div className="request-preview">
                                {endpoint.body.length > 100 
                                  ? endpoint.body.substring(0, 100) + '...' 
                                  : endpoint.body}
                              </div>
                            ) : (
                              <span style={{ color: '#999', fontStyle: 'italic' }}>No body</span>
                            )}
                          </td>

                          {/* Response */}
                          <td className={`service-response-cell ${result ? 'clickable-cell' : ''}`}
                              onClick={() => result && showDetailsModal(endpoint, result)}>
                            {result ? (
                              <div className={`response-preview ${result.success ? 'success' : 'error'}`}>
                                {result.data && result.data.length > 200 
                                  ? result.data.substring(0, 200) + '...' 
                                  : result.data || 'No response data'}
                              </div>
                            ) : (
                              <span style={{ color: '#999', fontStyle: 'italic' }}>Not executed</span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="service-status-cell">
                            {result ? (
                              <div>
                                {result.isInProgress ? (
                                  <span className="status-badge-table in-progress">
                                    <span className="spinner-small" style={{
                                      display: 'inline-block',
                                      width: '12px',
                                      height: '12px',
                                      border: '2px solid #f3f3f3',
                                      borderTop: '2px solid #007bff',
                                      borderRadius: '50%',
                                      animation: 'spin 1s linear infinite',
                                      marginRight: '6px'
                                    }}></span>
                                    In Progress
                                  </span>
                                ) : (
                                  <span className={`status-badge-table ${result.success ? 'success' : 'failure'}`}>
                                    {result.status} {result.statusText}
                                  </span>
                                )}
                                <div style={{ fontSize: '10px', color: '#666', marginTop: '4px' }}>
                                  {result.timestamp}
                                </div>
                              </div>
                            ) : (
                              <span className="status-badge-table pending">Pending</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="service-actions-cell">
                            <div className="action-buttons">
                              <button
                                className="edit-btn"
                                onClick={() => startEdit(originalIndex)}
                              >
                                ✏️ Edit
                              </button>
                              <button
                                className={`btn-execute ${isExecuting || isBulkExecuting ? 'executing' : ''}`}
                                onClick={() => showAuthenticationModal(endpoint, originalIndex)}
                                disabled={isExecuting || isBulkExecuting}
                              >
                                {isExecuting || isBulkExecuting ? '⏳' : '▶️'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="no-results">
                  {tableSearchTerm || statusFilter !== 'all' ? 
                    `No services found matching current filters` : 
                    'No services available. Add a new service or upload a Postman collection.'
                  }
                </div>
              )}

              {/* Pagination */}
              {sortedEndpoints.length > pageSize && (
                <div className="pagination-container">
                  <div className="pagination-info">
                    Showing {startIndex + 1}-{Math.min(startIndex + pageSize, sortedEndpoints.length)} of {sortedEndpoints.length} services
                  </div>
                  <div className="pagination-controls">
                    <button
                      className="pagination-btn"
                      onClick={() => handlePageChange(1)}
                      disabled={currentPage === 1}
                    >
                      First
                    </button>
                    <button
                      className="pagination-btn"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      
                      return (
                        <button
                          key={pageNum}
                          className={`pagination-btn ${pageNum === currentPage ? 'active' : ''}`}
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    
                    <button
                      className="pagination-btn"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                    <button
                      className="pagination-btn"
                      onClick={() => handlePageChange(totalPages)}
                      disabled={currentPage === totalPages}
                    >
                      Last
                    </button>
                    
                    <div className="page-size-selector">
                      <span>Show:</span>
                      <select
                        value={pageSize}
                        onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                        className="page-size-select"
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Cards view for individual results
            individualResults && Object.keys(individualResults).length > 0 && (
              <div className="services-grid">
                {Object.entries(individualResults).map(([index, result]) => {
                  const endpoint = endpoints[parseInt(index)];
                  return (
                    <div key={index} className={`service-card ${result.isInProgress ? 'in-progress' : (result.success ? 'success' : 'failure')}`}>
                      <div className="service-header">
                        <div className="service-title">
                          <span className={`service-method method-${endpoint.method}`}>
                            {endpoint.method}
                          </span>
                          {endpoint.name}
                          {result.isInProgress ? (
                            <span className="status-badge in-progress">
                              <span className="spinner-small" style={{
                                display: 'inline-block',
                                width: '12px',
                                height: '12px',
                                border: '2px solid #f3f3f3',
                                borderTop: '2px solid #007bff',
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite',
                                marginRight: '6px'
                              }}></span>
                              🔄 In Progress
                            </span>
                          ) : (
                            <span className={`status-badge ${result.success ? 'success' : 'failure'}`}>
                              {result.success ? '✅ Success' : '❌ Failed'}
                            </span>
                          )}
                        </div>
                        <div className="service-url">{endpoint.url}</div>
                      </div>
                      <div className="service-body">
                        <div style={{ marginBottom: '15px' }}>
                          <strong>Status:</strong> {result.status} {result.statusText}
                          <span style={{ float: 'right', fontSize: '12px', color: '#666' }}>
                            {result.timestamp}
                          </span>
                        </div>
                        <div className="response-section">
                          <div className="response-header">Response:</div>
                          <div className={`response-content ${result.isInProgress ? 'in-progress' : (result.success ? 'json' : 'error')}`}>
                            {typeof result.data === 'string' ? result.data : JSON.stringify(result.data, null, 2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {(!individualResults || Object.keys(individualResults).length === 0) && viewMode === 'cards' && (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px', 
              color: '#666',
              background: '#f8f9fa',
              borderRadius: '8px',
              border: '2px dashed #dee2e6'
            }}>
              <h4>No services executed yet</h4>
              <p>Use the table view to execute individual services and see results here.</p>
            </div>
          )}
        </div>
      )}

      {response && !selectAll && (
        <div className="section">
          <h2>Response</h2>
          <pre style={{ 
            backgroundColor: '#f8f9fa', 
            padding: '15px', 
            borderRadius: '4px',
            overflow: 'auto',
            maxHeight: '500px',
            whiteSpace: 'pre-wrap',
            fontSize: '14px'
          }}>
            {response}
          </pre>
        </div>
      )}
      
      {/* Authentication Modal */}
      {showAuthModal && pendingEndpoint && (
        <div className="modal-overlay" onClick={closeAuthModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                🔐 Select Authentication Method
              </h3>
              <button className="modal-close" onClick={closeAuthModal}>
                ×
              </button>
            </div>
            <div className="modal-body">
              {pendingEndpoint.isBulk ? (
                <div style={{ marginBottom: '20px' }}>
                  <strong>🚀 Bulk Execution:</strong> {pendingEndpoint.selectedServices.length} service(s) selected<br/>
                  <small style={{ color: '#6c757d' }}>
                    The same authentication will be applied to all selected services
                  </small>
                  <div style={{ 
                    marginTop: '10px',
                    padding: '10px',
                    background: '#f8f9fa',
                    borderRadius: '4px',
                    border: '1px solid #dee2e6',
                    maxHeight: '100px',
                    overflowY: 'auto'
                  }}>
                    <strong>Selected Services:</strong>
                    <ul style={{ margin: '5px 0', paddingLeft: '20px' }}>
                      {pendingEndpoint.selectedServices.map(index => {
                        const endpoint = endpoints[index];
                        return endpoint ? (
                          <li key={index} style={{ fontSize: '12px', marginBottom: '2px' }}>
                            <span className={`service-method method-${endpoint.method}`} style={{ fontSize: '10px' }}>
                              {endpoint.method}
                            </span> {endpoint.name}
                          </li>
                        ) : null;
                      })}
                    </ul>
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: '20px' }}>
                  <strong>Service:</strong> {pendingEndpoint.name}<br/>
                  <strong>URL:</strong> {pendingEndpoint.url}<br/>
                  <strong>Method:</strong> <span className={`service-method method-${pendingEndpoint.method}`}>{pendingEndpoint.method}</span>
                </div>
              )}

              {/* Authentication Type Selection */}
              <div className="auth-type-selector" style={{ marginBottom: '20px' }}>
                <label className="auth-type-option">
                  <input
                    type="radio"
                    name="modalAuthType"
                    value="basic"
                    checked={modalAuthType === 'basic'}
                    onChange={(e) => setModalAuthType(e.target.value)}
                  />
                  🔐 Basic Authentication
                </label>
                <label className="auth-type-option">
                  <input
                    type="radio"
                    name="modalAuthType"
                    value="oauth"
                    checked={modalAuthType === 'oauth'}
                    onChange={(e) => setModalAuthType(e.target.value)}
                  />
                  🔑 OAuth Client Credentials
                </label>
              </div>

              {/* Basic Authentication Form */}
              {modalAuthType === 'basic' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Username:</label>
                    <input 
                      type="text"
                      placeholder="Enter username" 
                      value={modalUsername} 
                      onChange={e => setModalUsername(e.target.value)}
                      style={{ width: '100%', padding: '10px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Password:</label>
                    <input 
                      type="password"
                      placeholder="Enter password" 
                      value={modalPassword} 
                      onChange={e => setModalPassword(e.target.value)}
                      style={{ width: '100%', padding: '10px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                  </div>
                </div>
              )}

              {/* OAuth Authentication Form */}
              {modalAuthType === 'oauth' && (
                <div className="oauth-credentials">
                  {/* Existing Token Information */}
                  {modalOauthToken && (
                    <div className={`existing-token-info ${isModalTokenExpired() ? 'expired' : 'active'}`} style={{ 
                      marginBottom: '20px', 
                      padding: '15px', 
                      border: `2px solid ${isModalTokenExpired() ? '#dc3545' : '#28a745'}`, 
                      borderRadius: '8px',
                      backgroundColor: isModalTokenExpired() ? '#f8d7da' : '#d1edcc'
                    }}>
                      <h4 style={{ margin: '0 0 10px 0', color: isModalTokenExpired() ? '#721c24' : '#155724' }}>
                        {isModalTokenExpired() ? '⚠️ Global Token (Expired)' : '✅ Global Token (Active)'}
                      </h4>
                      
                      <div style={{ marginBottom: '10px' }}>
                        <strong>Token Preview:</strong> {modalOauthToken.substring(0, 30)}...
                      </div>
                      
                      <div style={{ marginBottom: '10px' }}>
                        <strong>Environment:</strong> {globalTokenEnvironment || 'Unknown'}
                      </div>
                      
                      {modalOauthTokenExpiry && (
                        <div style={{ marginBottom: '10px' }}>
                          <strong>Expires:</strong> {modalOauthTokenExpiry.toLocaleString()}
                          {!isModalTokenExpired() && (
                            <span style={{ marginLeft: '10px', color: '#28a745' }}>
                              ({Math.round((modalOauthTokenExpiry.getTime() - Date.now()) / (1000 * 60))} minutes remaining)
                            </span>
                          )}
                        </div>
                      )}
                      
                      <div style={{ marginBottom: '15px', fontSize: '14px', color: '#6c757d' }}>
                        <strong>Note:</strong> This token is shared across all APIs in this environment
                      </div>
                      
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        {!isModalTokenExpired() && (
                          <button
                            className="use-existing-token-btn"
                            onClick={() => {
                              // Token is already loaded, just inform user
                              alert('✅ Using existing active token for authentication.');
                            }}
                            style={{
                              padding: '8px 15px',
                              backgroundColor: '#28a745',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            ✅ Use Existing Token
                          </button>
                        )}
                        
                        <button
                          className="generate-new-token-btn"
                          onClick={() => {
                            // Clear current global token to force new generation
                            setModalOauthToken('');
                            setModalOauthTokenExpiry(null);
                            setGlobalOauthToken('');
                            setGlobalOauthTokenExpiry(null);
                          }}
                          style={{
                            padding: '8px 15px',
                            backgroundColor: isModalTokenExpired() ? '#dc3545' : '#007bff',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          {isModalTokenExpired() ? '🔄 Generate New Token (Required)' : '🔄 Generate New Token'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Token Generation Form (shown when no token or user wants to generate new) */}
                  {!modalOauthToken && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '15px' }}>
                      <div style={{ 
                        padding: '10px', 
                        backgroundColor: '#e7f3ff', 
                        border: '1px solid #b8daff', 
                        borderRadius: '6px',
                        fontSize: '14px',
                        color: '#0c5460'
                      }}>
                        <strong>🌐 Global Token:</strong> This token will be shared across all APIs in the same environment.
                      </div>
                      
                      <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Environment:</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <select
                            value={(pendingIndex !== null ? serviceEnvironments[pendingIndex] : null) || selectedEnvironment || ''}
                            onChange={(e) => {
                              if (pendingIndex !== null) {
                                handleServiceEnvironmentChange(pendingIndex, e.target.value);
                              }
                            }}
                            style={{ flex: 1, padding: '10px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ddd' }}
                          >
                            <option value="">Select Environment</option>
                            {environments.map(env => (
                              <option key={env.value} value={env.value}>
                                {env.label}
                                {env.isCustom && ' ✏️'}
                              </option>
                            ))}
                          </select>
                          <button 
                            onClick={() => setIsAddingEnvironment(true)}
                            title="Add Custom Environment"
                            style={{
                              padding: '10px',
                              fontSize: '14px',
                              background: '#17a2b8',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            ➕
                          </button>
                        </div>
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Client ID:</label>
                        <input 
                          type="text"
                          placeholder={globalClientId ? "Using saved Client ID" : "Enter Client ID"}
                          value={modalClientId} 
                          onChange={e => setModalClientId(e.target.value)}
                          style={{ width: '100%', padding: '10px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ddd' }}
                        />
                        {globalClientId && !modalClientId && (
                          <small style={{ color: '#6c757d', fontSize: '12px' }}>
                            Previously saved Client ID will be used
                          </small>
                        )}
                      </div>
                      <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Client Secret:</label>
                        <input 
                          type="password"
                          placeholder={globalClientSecret ? "Using saved Client Secret" : "Enter Client Secret"}
                          value={modalClientSecret} 
                          onChange={e => setModalClientSecret(e.target.value)}
                          style={{ width: '100%', padding: '10px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ddd' }}
                        />
                        {globalClientSecret && !modalClientSecret && (
                          <small style={{ color: '#6c757d', fontSize: '12px' }}>
                            Previously saved Client Secret will be used
                          </small>
                        )}
                      </div>
                      <button
                        className="fetch-token-btn"
                        onClick={fetchModalOAuthToken}
                        disabled={modalFetchingToken || (!modalClientId && !globalClientId) || (!modalClientSecret && !globalClientSecret)}
                        style={{ alignSelf: 'flex-start' }}
                      >
                        {modalFetchingToken ? '🔄 Fetching Global Token...' : '🔑 Get Global OAuth Token'}
                      </button>
                    </div>
                  )}

                  {/* OAuth Token Status (for newly generated tokens) */}
                  {modalOauthToken && !endpointAuthInfo[pendingIndex]?.oauthToken && (
                    <div className={`oauth-token-status ${isModalTokenExpired() ? 'expired' : 'active'}`}>
                      <div className="oauth-token-info">
                        <span>
                          {isModalTokenExpired() ? '❌ Token Expired' : '✅ Token Generated Successfully'}
                        </span>
                        {modalOauthTokenExpiry && (
                          <span style={{ fontSize: '14px' }}>
                            Expires: {modalOauthTokenExpiry.toLocaleString()}
                          </span>
                        )}
                        <button
                          className="refresh-token-btn"
                          onClick={fetchModalOAuthToken}
                          disabled={modalFetchingToken}
                        >
                          🔄 Refresh Token
                        </button>
                      </div>
                      <div className="oauth-token-preview">
                        Token: {modalOauthToken.substring(0, 20)}...
                      </div>
                    </div>
                  )}

                  <div className="oauth-endpoint-url">
                    🌐 OAuth Token URL: https://{(pendingIndex !== null ? serviceEnvironments[pendingIndex] : null) || selectedEnvironment || 'api-test1.test.intranet'}/oauth/token?grant_type=client_credentials
                  </div>
                </div>
              )}
            </div>
            
            <div className="modal-actions" style={{ padding: '20px', borderTop: '1px solid #dee2e6', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button 
                onClick={closeAuthModal}
                style={{
                  padding: '10px 20px',
                  fontSize: '16px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                onClick={executeWithAuth}
                disabled={
                  (modalAuthType === 'basic' && (!modalUsername || !modalPassword)) ||
                  (modalAuthType === 'oauth' && (!modalOauthToken || isModalTokenExpired()))
                }
                style={{
                  padding: '10px 20px',
                  fontSize: '16px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  opacity: 
                    (modalAuthType === 'basic' && (!modalUsername || !modalPassword)) ||
                    (modalAuthType === 'oauth' && (!modalOauthToken || isModalTokenExpired()))
                    ? 0.6 : 1
                }}
              >
                {pendingEndpoint && pendingEndpoint.isBulk 
                  ? `🚀 Execute ${pendingEndpoint.selectedServices.length} APIs`
                  : '🚀 Execute API Call'
                }
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Modal for Request/Response Details */}
      {showModal && modalData && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {modalData.endpoint.name} - Details
              </h3>
              <button className="modal-close" onClick={closeModal}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-info-grid">
                <div className="modal-info-item">
                  <div className="modal-info-label">Service Name</div>
                  <div className="modal-info-value">{modalData.endpoint.name}</div>
                </div>
                <div className="modal-info-item">
                  <div className="modal-info-label">HTTP Method</div>
                  <div className="modal-info-value">
                    <span className={`service-method method-${modalData.endpoint.method}`}>
                      {modalData.endpoint.method}
                    </span>
                  </div>
                </div>
                <div className="modal-info-item">
                  <div className="modal-info-label">URL</div>
                  <div className="modal-info-value">{modalData.endpoint.url}</div>
                </div>
                {modalData.result && (
                  <>
                    <div className="modal-info-item">
                      <div className="modal-info-label">Status</div>
                      <div className="modal-info-value">
                        <span className={`status-badge ${modalData.result.success ? 'success' : 'failure'}`}>
                          {modalData.result.status} {modalData.result.statusText}
                        </span>
                      </div>
                    </div>
                    <div className="modal-info-item">
                      <div className="modal-info-label">Executed At</div>
                      <div className="modal-info-value">{modalData.result.timestamp}</div>
                    </div>
                  </>
                )}
              </div>

              {modalData.endpoint.headers && modalData.endpoint.headers.length > 0 && (
                <div className="modal-section">
                  <h4>Request Headers</h4>
                  <div className="modal-code-block">
                    {modalData.endpoint.headers.map(header => 
                      `${header.key}: ${header.value}`
                    ).join('\n')}
                  </div>
                </div>
              )}

              {modalData.endpoint.body && (
                <div className="modal-section">
                  <h4>Request Body</h4>
                  <div className="modal-code-block">
                    {typeof modalData.endpoint.body === 'string' 
                      ? modalData.endpoint.body 
                      : JSON.stringify(modalData.endpoint.body, null, 2)}
                  </div>
                </div>
              )}

              {modalData.result && modalData.result.data && (
                <div className="modal-section">
                  <h4>Response Data</h4>
                  <div className={`modal-code-block ${modalData.result.success ? 'success' : 'error'}`}>
                    {typeof modalData.result.data === 'string' 
                      ? modalData.result.data 
                      : JSON.stringify(modalData.result.data, null, 2)}
                  </div>
                </div>
              )}

              {!modalData.result && (
                <div className="modal-section">
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '40px', 
                    color: '#6c757d',
                    fontStyle: 'italic'
                  }}>
                    This service hasn't been executed yet. Click the Execute button to see response data.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Environment Modal */}
      {isAddingEnvironment && (
        <div className="modal-overlay" onClick={() => setIsAddingEnvironment(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                🌍 Add Custom Environment
              </h3>
              <button className="modal-close" onClick={() => setIsAddingEnvironment(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                    Environment URL/Hostname *
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g., api-custom.example.com"
                    value={newEnvironmentValue} 
                    onChange={e => setNewEnvironmentValue(e.target.value)}
                    style={{ 
                      width: '100%', 
                      padding: '10px', 
                      fontSize: '16px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd',
                      boxSizing: 'border-box'
                    }}
                    autoFocus
                  />
                  <small style={{ color: '#6c757d', fontSize: '12px' }}>
                    Enter just the hostname/domain (e.g., api.example.com)
                  </small>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
                    Display Label (Optional)
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g., Custom Environment - api-custom.example.com"
                    value={newEnvironmentLabel} 
                    onChange={e => setNewEnvironmentLabel(e.target.value)}
                    style={{ 
                      width: '100%', 
                      padding: '10px', 
                      fontSize: '16px', 
                      borderRadius: '4px', 
                      border: '1px solid #ddd',
                      boxSizing: 'border-box'
                    }}
                  />
                  <small style={{ color: '#6c757d', fontSize: '12px' }}>
                    If empty, will auto-generate: "Custom - {newEnvironmentValue}"
                  </small>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                onClick={addCustomEnvironment}
                disabled={!newEnvironmentValue.trim()}
                style={{
                  padding: '10px 20px',
                  fontSize: '16px',
                  fontWeight: '600',
                  backgroundColor: !newEnvironmentValue.trim() ? '#6c757d' : '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: !newEnvironmentValue.trim() ? 'not-allowed' : 'pointer',
                  marginRight: '10px'
                }}
              >
                Add Environment
              </button>
              <button
                onClick={() => {
                  setIsAddingEnvironment(false);
                  setNewEnvironmentValue('');
                  setNewEnvironmentLabel('');
                }}
                style={{
                  padding: '10px 20px',
                  fontSize: '16px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div className="edit-modal-overlay" onClick={cancelEdit}>
          <div className="edit-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="edit-modal-header">
              <h3 className="edit-modal-title">Edit Service</h3>
              <button className="edit-modal-close" onClick={cancelEdit}>
                ×
              </button>
            </div>
            <div className="edit-modal-body">
              <div className="edit-form-row">
                <div className="edit-form-group">
                  <label>Service Name *</label>
                  <input
                    type="text"
                    value={editFormData.name || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="edit-form-input"
                    placeholder="e.g., Get User Profile"
                  />
                </div>
                <div className="edit-form-group">
                  <label>HTTP Method</label>
                  <select
                    value={editFormData.method || 'GET'}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, method: e.target.value }))}
                    className="edit-form-select"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                    <option value="PATCH">PATCH</option>
                    <option value="OPTIONS">OPTIONS</option>
                  </select>
                </div>
              </div>
              <div className="edit-form-row">
                <div className="edit-form-group full-width">
                  <label>URL *</label>
                  <input
                    type="text"
                    value={editFormData.url || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, url: e.target.value }))}
                    className="edit-form-input"
                    placeholder="https://api.example.com/endpoint"
                  />
                </div>
              </div>
              <div className="edit-form-row">
                <div className="edit-form-group full-width">
                  <label>Request Body (JSON)</label>
                  <textarea
                    value={editFormData.body || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, body: e.target.value }))}
                    className="edit-form-textarea"
                    placeholder="Request body in JSON format (optional)"
                  />
                </div>
              </div>
              <div className="edit-form-row">
                <div className="edit-form-group full-width">
                  <label>Headers (JSON)</label>
                  <textarea
                    value={editFormData.headers || ''}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, headers: e.target.value }))}
                    className="edit-form-textarea"
                    placeholder='Headers in JSON format, e.g., [{"key": "Content-Type", "value": "application/json"}]'
                  />
                </div>
              </div>
            </div>
            <div className="edit-modal-actions">
              <button className="edit-modal-save-btn" onClick={saveEdit}>
                Save Changes
              </button>
              <button className="edit-modal-cancel-btn" onClick={cancelEdit}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
