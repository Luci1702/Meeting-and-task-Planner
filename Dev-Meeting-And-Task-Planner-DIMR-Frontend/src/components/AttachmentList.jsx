import React from 'react';
import { FileText, Download, Trash2, File as FileIcon, ExternalLink, ShieldAlert } from 'lucide-react';
import fileService from '../services/fileService';
import AlertService from '../services/alertService';

const AttachmentItem = ({ file, isOrganizer, onDelete }) => {
  const isImage = file.fileType?.startsWith('image/');
  const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api') + '/attachments';
  
  const handleDelete = async () => {
    const result = await AlertService.deleteConfirm(
      'Delete Attachment?',
      'Are you sure you want to delete this official document?'
    );

    if (result.isConfirmed) {
      try { 
        await fileService.deleteAttachment(file.id); 
        onDelete(file.id); 
      }
      catch (error) { /* handled */ }
    }
  };

  return (
    <div className="app-card p-3 d-flex align-items-center justify-content-between bg-light border-secondary-subtle transition-all">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <div className="d-flex align-items-center justify-content-center flex-shrink-0 border transition-all"
             style={{ 
               width: '3rem', 
               height: '3rem', 
               backgroundColor: isImage ? 'rgba(241, 244, 248, 0.14)' : '#f1f5f9', 
               borderColor: isImage ? 'rgba(241, 244, 248, 0.4)' : '#e2e8f0', 
               color: isImage ? '#002D62' : '#64748b' 
             }}>
          {isImage ? <FileText size={20} strokeWidth={2} /> : <FileIcon size={20} strokeWidth={2} />}
        </div>
        <div className="min-w-0">
          <p className="small fw-bold text-dark text-truncate uppercase tracking-tight mb-0">{file.fileName}</p>
          <div className="d-flex flex-column">
            <span className="fw-bold text-secondary uppercase tracking-widest text-10">{file.fileType || 'PROTOCOL-DOC'}</span>
            <span className="fw-bold text-secondary text-opacity-50 uppercase tracking-widest italic text-10">Ref: #{file.id}</span>
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2">
        <a 
          href={`${API_BASE_URL}/${file.id}/download`} 
          download 
          className="btn btn-sm btn-light border-secondary-subtle d-flex align-items-center justify-content-center p-2"
          title="Download Official Record"
        >
          <Download size={16} strokeWidth={2.5} />
        </a>
        <button 
          onClick={() => window.open(`${API_BASE_URL}/${file.id}/download`, '_blank')}
          className="btn btn-sm btn-light border-secondary-subtle d-flex align-items-center justify-content-center p-2 text-primary"
          title="Audit Preview"
        >
          <ExternalLink size={16} strokeWidth={2.5} />
        </button>
        {isOrganizer && (
          <button 
            onClick={handleDelete}
            className="btn btn-sm btn-light border-secondary-subtle d-flex align-items-center justify-content-center p-2 text-danger"
            title="Revoke Permission"
          >
            <Trash2 size={16} strokeWidth={2.5} />
          </button>
        )}
      </div>
    </div>
  );
};

const AttachmentList = ({ attachments, isOrganizer, onDelete }) => {
  if (!attachments || attachments.length === 0) {
    return (
      <div className="p-5 border-2 border-dashed border-secondary-subtle rounded-0 d-flex flex-column align-items-center justify-content-center text-center bg-light opacity-50">
        <ShieldAlert size={32} className="text-secondary opacity-25 mb-3" strokeWidth={1.5} />
        <p className="small fw-bold text-secondary uppercase tracking-widest mb-0">No strategic attachments found</p>
        <p className="small fw-medium text-secondary text-opacity-50 uppercase tracking-widest mt-1 italic mb-0">Registry check complete</p>
      </div>
    );
  }

  return (
    <div className="row g-3">
      {attachments.map(file => (
        <div className="col-12 col-md-6" key={file.id}>
          <AttachmentItem file={file} isOrganizer={isOrganizer} onDelete={onDelete} />
        </div>
      ))}
    </div>
  );
};

export default AttachmentList;
