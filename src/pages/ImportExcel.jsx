import { useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiUpload, FiCheckCircle } from 'react-icons/fi';

const ImportExcel = () => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file) { toast.error('Please select a file'); return; }

        const formData = new FormData();
        formData.append('file', file);

        setLoading(true);
        setResult(null);
        try {
            const res = await api.post('/import/activities', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setResult(res.data);
            toast.success('Import completed!');
            setFile(null);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Import failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1>Import Excel</h1>
                <p>Upload the existing SMOH Activity Plan spreadsheet to bulk-import activities</p>
            </div>

            <div className="chart-card" style={{ maxWidth: 600 }}>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label className="form-label fw-bold">Select Excel File (.xlsx, .xls, .csv)</label>
                        <input
                            type="file"
                            className="form-control"
                            accept=".xlsx,.xls,.csv"
                            onChange={(e) => setFile(e.target.files[0])}
                        />
                        <div className="form-text mt-2">
                            The file should contain columns like: <strong>Week, Date, Activity, Description, Responsible Person/Team, Status, Remarks</strong>
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary" disabled={loading || !file}>
                        {loading ? (
                            <><span className="spinner-border spinner-border-sm me-2" />Importing...</>
                        ) : (
                            <><FiUpload className="me-1" /> Import Activities</>
                        )}
                    </button>
                </form>

                {result && (
                    <div className="alert alert-success mt-4 d-flex align-items-center gap-2">
                        <FiCheckCircle size={20} />
                        <div>
                            <strong>{result.message}</strong>
                            <div>{result.rows_imported} rows imported successfully.</div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ImportExcel;
