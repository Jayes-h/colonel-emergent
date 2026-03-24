import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { LayoutDashboard, Bot, Upload, FileText, Download, Trash2, Eye } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/modal';
import api from '../../lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';

const AgentWorkspace = () => {
  const { brandId, agentId } = useParams();
  const navigate = useNavigate();
  const [agent, setAgent] = useState(null);
  const [masterData, setMasterData] = useState({ sku_master: [], ledger_master: [] });
  const [files, setFiles] = useState([]);
  const [showMasterData, setShowMasterData] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [formData, setFormData] = useState({
    month: '',
    year: new Date().getFullYear().toString(),
    file_type: 'B2B',
    inventory_type: 'With',
    salesFile: null
  });

  const sidebarItems = [
    { path: `/brands/${brandId}/dashboard`, label: 'Dashboard', icon: LayoutDashboard, testId: 'nav-dashboard' },
    { path: `/brands/${brandId}/agents`, label: 'Agents', icon: Bot, testId: 'nav-agents' }
  ];

  useEffect(() => {
    fetchData();
  }, [brandId, agentId]);

  const fetchData = async () => {
    try {
      const agentType = await detectAgentType();
      const [agentRes, masterRes, filesRes] = await Promise.all([
        api.get(`/api/agents`),
        api.get(`/api/brands/${brandId}/agents/${agentId}/${agentType}/master-data`),
        api.get(`/api/brands/${brandId}/agents/${agentId}/${agentType}/files`)
      ]);
      
      const currentAgent = agentRes.data.find(a => a.id === agentId);
      setAgent(currentAgent);
      setMasterData(masterRes.data);
      setFiles(filesRes.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const detectAgentType = async () => {
    try {
      const response = await api.get(`/api/agents`);
      const currentAgent = response.data.find(a => a.id === agentId);
      if (currentAgent?.name?.toLowerCase().includes('amazon')) return 'amazon';
      if (currentAgent?.name?.toLowerCase().includes('flipkart')) return 'flipkart';
      return 'amazon';
    } catch (error) {
      return 'amazon';
    }
  };

  const handleUploadMaster = async (type, file) => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const agentType = await detectAgentType();
      await api.post(`/api/brands/${brandId}/agents/${agentId}/${agentType}/${type}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(`${type === 'sku-master' ? 'SKU' : 'Ledger'} Master uploaded successfully`);
      fetchData();
    } catch (error) {
      toast.error('Upload failed');
    }
  };

  const handleGenerateFile = async (e) => {
    e.preventDefault();
    if (!formData.salesFile) {
      toast.error('Please select a sales file');
      return;
    }

    const data = new FormData();
    data.append('file', formData.salesFile);
    data.append('month', formData.month);
    data.append('year', formData.year);
    data.append('file_type', formData.file_type);
    data.append('inventory_type', formData.inventory_type);

    try {
      const agentType = await detectAgentType();
      await api.post(`/api/brands/${brandId}/agents/${agentId}/${agentType}/generate`, data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Working file generated successfully');
      fetchData();
      setFormData({ ...formData, salesFile: null });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate file');
    }
  };

  const handleDownload = async (fileId) => {
    try {
      const agentType = await detectAgentType();
      const response = await api.get(
        `/api/brands/${brandId}/agents/${agentId}/${agentType}/files/${fileId}/download`,
        { responseType: 'blob' }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `working_file_${fileId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('File downloaded');
    } catch (error) {
      toast.error('Download failed');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;

    try {
      const agentType = await detectAgentType();
      await api.delete(`/api/brands/${brandId}/agents/${agentId}/${agentType}/files/${fileId}`);
      toast.success('File deleted');
      fetchData();
    } catch (error) {
      toast.error('Delete failed');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
      </div>
    );
  }

  const isFlipkart = agent?.name?.toLowerCase().includes('flipkart');

  return (
    <DashboardLayout sidebarItems={sidebarItems}>
      <div className="p-6" data-testid="agent-workspace">
        <div className="mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/brands/${brandId}/dashboard`)}
            className="mb-4"
            data-testid="back-button"
          >
            ← Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{agent?.name}</h1>
          <p className="text-slate-600 mt-1">{agent?.description}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Upload Master Data</CardTitle>
              <CardDescription>Upload SKU and Ledger master files</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="sku-master">SKU Master</Label>
                <Input
                  id="sku-master"
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => handleUploadMaster('sku-master', e.target.files[0])}
                  data-testid="sku-master-upload"
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="ledger-master">Ledger Master</Label>
                <Input
                  id="ledger-master"
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => handleUploadMaster('ledger-master', e.target.files[0])}
                  data-testid="ledger-master-upload"
                  className="mt-2"
                />
              </div>
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => setShowMasterData(true)}
                data-testid="view-master-data-button"
              >
                <Eye className="mr-2 h-4 w-4" />
                View Master Data
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generate Working File</CardTitle>
              <CardDescription>Process sales data with master information</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerateFile} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="month">Month</Label>
                    <Select
                      id="month"
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                      required
                      data-testid="month-select"
                    >
                      <option value="">Select</option>
                      {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="year">Year</Label>
                    <Input
                      id="year"
                      type="number"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                      required
                      data-testid="year-input"
                    />
                  </div>
                </div>

                {!isFlipkart && (
                  <div>
                    <Label htmlFor="file-type">File Type</Label>
                    <Select
                      id="file-type"
                      value={formData.file_type}
                      onChange={(e) => setFormData({ ...formData, file_type: e.target.value })}
                      data-testid="file-type-select"
                    >
                      <option value="B2B">B2B</option>
                      <option value="B2C">B2C</option>
                    </Select>
                  </div>
                )}

                <div>
                  <Label htmlFor="inventory-type">Inventory</Label>
                  <Select
                    id="inventory-type"
                    value={formData.inventory_type}
                    onChange={(e) => setFormData({ ...formData, inventory_type: e.target.value })}
                    data-testid="inventory-select"
                  >
                    <option value="With">With Inventory</option>
                    <option value="Without">Without Inventory</option>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="sales-file">Sales File</Label>
                  <Input
                    id="sales-file"
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => setFormData({ ...formData, salesFile: e.target.files[0] })}
                    required
                    data-testid="sales-file-upload"
                    className="mt-2"
                  />
                </div>

                <Button type="submit" className="w-full" data-testid="generate-button">
                  <Upload className="mr-2 h-4 w-4" />
                  Generate Working File
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Generated Files</CardTitle>
            <CardDescription>Download or delete previously generated working files</CardDescription>
          </CardHeader>
          <CardContent>
            {files.length === 0 ? (
              <div className="py-8 text-center text-slate-600" data-testid="no-files-message">
                <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                No files generated yet
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg" data-testid="files-table">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Month</TableHead>
                      <TableHead>Year</TableHead>
                      {!isFlipkart && <TableHead>Type</TableHead>}
                      <TableHead>Inventory</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {files.map((file) => (
                      <TableRow key={file.id} data-testid={`file-row-${file.id}`}>
                        <TableCell className="font-medium">{file.month}</TableCell>
                        <TableCell>{file.year}</TableCell>
                        {!isFlipkart && <TableCell><Badge variant="secondary">{file.file_type}</Badge></TableCell>}
                        <TableCell>{file.inventory_type}</TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {file.created_at ? format(new Date(file.created_at), 'dd MMM yyyy') : 'N/A'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleDownload(file.id)}
                              data-testid={`download-${file.id}`}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(file.id)}
                              data-testid={`delete-${file.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={showMasterData} onOpenChange={setShowMasterData}>
        <DialogContent onClose={() => setShowMasterData(false)} className="max-w-4xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Master Data</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">SKU Master ({masterData.sku_master?.length || 0} records)</h3>
              {masterData.sku_master?.length > 0 ? (
                <div className="border rounded-lg overflow-auto max-h-60">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {Object.keys(masterData.sku_master[0]).map(key => (
                          <TableHead key={key}>{key}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {masterData.sku_master.slice(0, 10).map((row, idx) => (
                        <TableRow key={idx}>
                          {Object.values(row).map((val, i) => (
                            <TableCell key={i} className="text-xs">{val}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-sm text-slate-600">No SKU master data uploaded</p>
              )}
            </div>

            <div>
              <h3 className="font-semibold mb-2">Ledger Master ({masterData.ledger_master?.length || 0} records)</h3>
              {masterData.ledger_master?.length > 0 ? (
                <div className="border rounded-lg overflow-auto max-h-60">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {Object.keys(masterData.ledger_master[0]).map(key => (
                          <TableHead key={key}>{key}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {masterData.ledger_master.slice(0, 10).map((row, idx) => (
                        <TableRow key={idx}>
                          {Object.values(row).map((val, i) => (
                            <TableCell key={i} className="text-xs">{val}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-sm text-slate-600">No ledger master data uploaded</p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AgentWorkspace;