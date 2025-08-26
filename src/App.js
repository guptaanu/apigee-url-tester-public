import React, { useState, useEffect, useRef } from 'react';
import './App.css';

function App() {
  const [endpoints, setEndpoints] = useState([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [response, setResponse] = useState('');
  const [selectedUrl, setSelectedUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);
  const [selectedEnvironment, setSelectedEnvironment] = useState('');
  const [endpointFilter, setEndpointFilter] = useState('');
  const [showEndpointDropdown, setShowEndpointDropdown] = useState(false);
  const [selectAll, setSelectAll] = useState(false);
  const [runningAll, setRunningAll] = useState(false);
  const [allResults, setAllResults] = useState([]);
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
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowEndpointDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Environment options
  const environments = [
    { label: 'Internal Test1 - api-test1.test.intranet', value: 'api-test1.test.intranet' },
    { label: 'Internal Test2 - api-test2.test.intranet', value: 'api-test2.test.intranet' },
        { label: 'Internal Test4 - api-test4.test.intranet', value: 'api-test4.test.intranet' },

    { label: 'Internal Prod - api.corp.intranet', value: 'api.corp.intranet' },
    { label: 'External Prod - api.lumen.com', value: 'api.lumen.com' },
    { label: 'External Test1 - api-test1.lumen.com', value: 'api-test1.lumen.com' },
    { label: 'External Test2 - api-test2.lumen.com', value: 'api-test2.lumen.com' },
       { label: 'External Test4 - api-test4.lumen.com', value: 'api-test4.lumen.com' },

  ];

  // Parse Postman JSON and extract URLs
  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      const json = JSON.parse(text);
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
      setSelectedUrl('');
      setEndpointFilter('');
      setShowEndpointDropdown(false);
      setSelectAll(false);
      setAllResults([]);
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

  // Handle endpoint selection
  const handleEndpointSelection = (endpoint) => {
    setSelectedUrl(endpoint.url);
    setSelectedEndpoint(endpoint);
    setEndpointFilter(`${endpoint.name} (${endpoint.method}) - ${endpoint.url}`);
    setShowEndpointDropdown(false);
    
    // Pre-fill credentials if they exist in the Postman collection
    if (endpoint && endpoint.auth && endpoint.auth.type === 'basic') {
      const basicAuth = endpoint.auth.basic || [];
      const user = basicAuth.find(item => item.key === 'username');
      const pass = basicAuth.find(item => item.key === 'password');
      
      if (user) setUsername(user.value || '');
      if (pass) setPassword(pass.value || '');
    }
  };

  // Handle endpoint filter change
  const handleEndpointFilterChange = (e) => {
    const value = e.target.value;
    setEndpointFilter(value);
    setShowEndpointDropdown(value.length > 0);
    
    // Clear selection if input is cleared
    if (value === '') {
      setSelectedUrl('');
      setSelectedEndpoint(null);
    }
  };

  // Handle "Select All" toggle
  const handleSelectAllToggle = () => {
    setSelectAll(!selectAll);
    if (!selectAll) {
      // When selecting all, clear individual selection
      setSelectedUrl('');
      setSelectedEndpoint(null);
      setEndpointFilter('Select All Endpoints');
      setShowEndpointDropdown(false);
    } else {
      // When deselecting all, clear the filter
      setEndpointFilter('');
      setAllResults([]);
    }
  };

  // Run all endpoints
  const runAllEndpoints = async () => {
    if (!endpoints.length) {
      setResponse('No endpoints available to run.');
      return;
    }

    setRunningAll(true);
    setAllResults([]);
    setResponse('Running all endpoints...\n\n');

    const results = [];
    
    for (let i = 0; i < endpoints.length; i++) {
      const endpoint = endpoints[i];
      
      try {
        setResponse(prev => prev + `[${i + 1}/${endpoints.length}] Testing: ${endpoint.name}\n`);
        
        const headers = new Headers();
        
        // Add basic auth if username and password are provided
        if (username && password) {
          headers.set('Authorization', 'Basic ' + btoa(`${username}:${password}`));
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
            }
          });
        }
        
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
          endpoint: endpoint,
          status: res.status,
          statusText: res.statusText,
          data: data,
          success: res.ok
        };
        
        results.push(result);
        
      } catch (err) {
        const result = {
          endpoint: endpoint,
          status: 'ERROR',
          statusText: err.message,
          data: 'Failed to connect',
          success: false
        };
        
        results.push(result);
      }
    }
    
    setAllResults(results);
    setRunningAll(false);
    
    // Generate summary response
    const successful = results.filter(r => r.success).length;
    const failed = results.length - successful;
    
    let summaryResponse = `\n=== EXECUTION SUMMARY ===\n`;
    summaryResponse += `Total Endpoints: ${results.length}\n`;
    summaryResponse += `Successful: ${successful}\n`;
    summaryResponse += `Failed: ${failed}\n\n`;
    
    summaryResponse += `=== DETAILED RESULTS ===\n\n`;
    
    results.forEach((result, index) => {
      const status = result.success ? '✅' : '❌';
      summaryResponse += `${status} [${index + 1}] ${result.endpoint.name} (${result.endpoint.method})\n`;
      summaryResponse += `    Status: ${result.status} ${result.statusText}\n`;
      summaryResponse += `    URL: ${result.endpoint.url}\n`;
      if (!result.success) {
        summaryResponse += `    Error: ${result.data}\n`;
      }
      summaryResponse += `\n`;
    });
    
    setResponse(summaryResponse);
  };

  // Run individual endpoint from table
  const runIndividualEndpoint = async (endpoint, index) => {
    if (!username || !password) {
      alert('Please enter username and password first.');
      return;
    }

    setExecutingEndpoint(index);
    
    try {
      const headers = new Headers();
      
      // Add basic auth
      headers.set('Authorization', 'Basic ' + btoa(`${username}:${password}`));
      
      // Add content type for requests with body
      if (endpoint.body && (endpoint.method === 'POST' || endpoint.method === 'PUT')) {
        headers.set('Content-Type', 'application/json');
      }
      
      // Add any additional headers from Postman
      if (endpoint.headers && endpoint.headers.length > 0) {
        endpoint.headers.forEach(header => {
          if (header.key && header.value && !header.disabled) {
            headers.set(header.key, header.value);
          }
        });
      }
      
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
        timestamp: new Date().toLocaleTimeString()
      };
      
      setIndividualResults(prev => ({
        ...prev,
        [index]: result
      }));
      
    } catch (err) {
      const result = {
        status: 'ERROR',
        statusText: err.message,
        data: 'Failed to connect',
        success: false,
        timestamp: new Date().toLocaleTimeString()
      };
      
      setIndividualResults(prev => ({
        ...prev,
        [index]: result
      }));
    } finally {
      setExecutingEndpoint(null);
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
      const urlObj = new URL(newService.url);
      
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

      setEndpoints(prev => [...prev, newEndpoint]);
      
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
    
    if (statusFilter === 'success') return result && result.success;
    if (statusFilter === 'failure') return result && !result.success;
    if (statusFilter === 'pending') return !result;
    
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
        
        aValue = aResult ? (aResult.success ? 'success' : 'failure') : 'pending';
        bValue = bResult ? (bResult.success ? 'success' : 'failure') : 'pending';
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

    endpoints.forEach((_, index) => {
      const result = individualResults[index];
      if (result) {
        if (result.success) success++;
        else failure++;
      } else {
        pending++;
      }
    });

    return { total, success, failure, pending };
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

  const handleBulkExecute = async () => {
    if (selectedRows.size === 0) {
      alert('Please select services to execute.');
      return;
    }

    if (!username || !password) {
      alert('Please enter username and password first.');
      return;
    }

    const selectedIndices = Array.from(selectedRows);
    
    for (const index of selectedIndices) {
      const endpoint = endpoints[index];
      if (endpoint) {
        await runIndividualEndpoint(endpoint, index);
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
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
      setEndpoints(prev => prev.map((ep, i) => {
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
      }));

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

  // Handle environment change
  const handleEnvironmentChange = (e) => {
    const newEnv = e.target.value;
    setSelectedEnvironment(newEnv);
    
    // Update all endpoint URLs with new environment
    const updatedEndpoints = endpoints.map(endpoint => {
      try {
        const urlObj = new URL(endpoint.originalUrl);
        urlObj.hostname = newEnv;
        return {
          ...endpoint,
          url: urlObj.toString()
        };
      } catch {
        return endpoint; // Keep original if URL parsing fails
      }
    });
    
    setEndpoints(updatedEndpoints);
    
    // Update selected URL if one is selected
    if (selectedUrl) {
      try {
        const urlObj = new URL(selectedUrl);
        urlObj.hostname = newEnv;
        setSelectedUrl(urlObj.toString());
        
        // Update selected endpoint
        const updatedSelectedEndpoint = updatedEndpoints.find(ep => ep.url === urlObj.toString());
        setSelectedEndpoint(updatedSelectedEndpoint);
        
        // Update filter text with new URL
        if (updatedSelectedEndpoint) {
          setEndpointFilter(`${updatedSelectedEndpoint.name} (${updatedSelectedEndpoint.method}) - ${updatedSelectedEndpoint.url}`);
        }
      } catch {
        // Keep original if URL parsing fails
      }
    }
  };

  // Run selected API
  const runApi = async () => {
    if (selectAll) {
      await runAllEndpoints();
      return;
    }
    
    if (!selectedUrl || !selectedEndpoint) {
      setResponse('Please select an endpoint first.');
      return;
    }
    
    setLoading(true);
    setResponse('Sending request...');
    
    try {
      const headers = new Headers();
      
      // Add basic auth if username and password are provided
      if (username && password) {
        headers.set('Authorization', 'Basic ' + btoa(`${username}:${password}`));
      }
      
      // Add content type for requests with body
      if (selectedEndpoint.body && (selectedEndpoint.method === 'POST' || selectedEndpoint.method === 'PUT')) {
        headers.set('Content-Type', 'application/json');
      }
      
      // Add any additional headers from Postman
      if (selectedEndpoint.headers && selectedEndpoint.headers.length > 0) {
        selectedEndpoint.headers.forEach(header => {
          if (header.key && header.value && !header.disabled) {
            headers.set(header.key, header.value);
          }
        });
      }
      
      const options = {
        method: selectedEndpoint.method,
        headers,
        mode: 'cors'
      };
      
      // Add body for POST/PUT requests
      if (selectedEndpoint.body && (selectedEndpoint.method === 'POST' || selectedEndpoint.method === 'PUT')) {
        options.body = selectedEndpoint.body;
      }
      
      const res = await fetch(selectedEndpoint.url, options);
      const contentType = res.headers.get('content-type');
      
      let data;
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
        data = JSON.stringify(data, null, 2);
      } else {
        data = await res.text();
      }
      
      setResponse(`Status: ${res.status} ${res.statusText}\n\n${data}`);
    } catch (err) {
      setResponse('Error: ' + err.message + '\n\nNote: This might be a CORS issue. For production use, consider setting up a backend proxy.');
    } finally {
      setLoading(false);
    }
  };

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
            <h2>2. Authentication</h2>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input 
                placeholder="Username" 
                value={username} 
                onChange={e => setUsername(e.target.value)}
                style={{ padding: '10px', fontSize: '16px', minWidth: '200px' }}
              />
              <input 
                placeholder="Password" 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)}
                style={{ padding: '10px', fontSize: '16px', minWidth: '200px' }}
              />
            </div>
            {selectedEndpoint && selectedEndpoint.auth && selectedEndpoint.auth.type === 'basic' && (
              <p style={{ color: 'green', margin: '5px 0' }}>
                ✓ Credentials pre-filled from Postman collection
              </p>
            )}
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
          <h2>3. API Services</h2>
          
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
                      <option value="pending">⏳ Pending</option>
                    </select>
                  </div>
                </div>
                <button 
                  className="btn-add-service"
                  onClick={() => setShowAddForm(!showAddForm)}
                >
                  ➕ Add New Service
                </button>
              </div>

              {/* Bulk Operations Bar */}
              <div className={`bulk-operations-bar ${selectedRows.size > 0 ? 'active' : ''}`}>
                <div className="bulk-info">
                  {selectedRows.size} service(s) selected
                </div>
                <div className="bulk-actions">
                  <label>Environment:</label>
                  <select
                    value={bulkEnvironment}
                    onChange={(e) => setBulkEnvironment(e.target.value)}
                    className="bulk-env-selector"
                  >
                    <option value="">Select Environment</option>
                    {environments.map(env => (
                      <option key={env.value} value={env.value}>
                        {env.label}
                      </option>
                    ))}
                  </select>
                  <button 
                    className="bulk-action-btn"
                    onClick={handleBulkEnvironmentChange}
                    disabled={!bulkEnvironment}
                  >
                    Apply Environment
                  </button>
                  <button 
                    className="bulk-action-btn execute"
                    onClick={handleBulkExecute}
                  >
                    Execute Selected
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
                            <select
                              value={currentEnv || ''}
                              onChange={(e) => handleServiceEnvironmentChange(originalIndex, e.target.value)}
                              className="env-select"
                            >
                              <option value="">Default</option>
                              {environments.map(env => (
                                <option key={env.value} value={env.value}>
                                  {env.label.replace(' - ', '\n')}
                                </option>
                              ))}
                            </select>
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
                                <span className={`status-badge-table ${result.success ? 'success' : 'failure'}`}>
                                  {result.status} {result.statusText}
                                </span>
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
                                className={`btn-execute ${isExecuting ? 'executing' : ''}`}
                                onClick={() => runIndividualEndpoint(endpoint, originalIndex)}
                                disabled={isExecuting || !username || !password}
                              >
                                {isExecuting ? '⏳' : '▶️'}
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
                    <div key={index} className={`service-card ${result.success ? 'success' : 'failure'}`}>
                      <div className="service-header">
                        <div className="service-title">
                          <span className={`service-method method-${endpoint.method}`}>
                            {endpoint.method}
                          </span>
                          {endpoint.name}
                          <span className={`status-badge ${result.success ? 'success' : 'failure'}`}>
                            {result.success ? '✅ Success' : '❌ Failed'}
                          </span>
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
                          <div className={`response-content ${result.success ? 'json' : 'error'}`}>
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
      
      {selectedEndpoint && !selectAll && (
        <div className="section endpoint-details">
          <h3>Selected Endpoint Details:</h3>
          <p><strong>Name:</strong> {selectedEndpoint.name}</p>
          <p><strong>Method:</strong> {selectedEndpoint.method}</p>
          <p><strong>URL:</strong> {selectedEndpoint.url}</p>
          {selectedEnvironment && (
            <p><strong>Environment:</strong> <span className="success-message">{selectedEnvironment}</span></p>
          )}
          {selectedEndpoint.body && (
            <div>
              <strong>Request Body:</strong>
              <pre style={{ backgroundColor: '#fff', padding: '10px', borderRadius: '4px', overflow: 'auto' }}>
                {selectedEndpoint.body}
              </pre>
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
