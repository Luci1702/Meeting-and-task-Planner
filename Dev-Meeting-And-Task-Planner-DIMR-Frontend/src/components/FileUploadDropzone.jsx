import React, { useState } from 'react';
import { Upload, FileText, X, ShieldCheck, Info } from 'lucide-react';
import Swal from 'sweetalert2';
import { validateFileUpload } from '../utils/fileValidation';

const FileUploadDropzone = ({ onFileSelect, label = "Strategic Document Attachment" }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const validation = validateFileUpload(file);
    if (!validation.isValid) {
      Swal.fire({
        icon: 'error',
        title: 'Security Protocol Violation',
        text: validation.error,
        confirmButtonColor: '#002D62'
      });
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    onFileSelect(file);
  };

  const removeFile = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    onFileSelect(null);
  };

  return (
    <div className="d-flex flex-column gap-2">
      <label className="micro-label mb-2 d-flex align-items-center gap-2">
         {label} <ShieldCheck size={10} className="text-primary-dark" />
      </label>
      
      <div 
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { 
            e.preventDefault(); 
            setIsDragging(false); 
            const file = e.dataTransfer.files[0]; 
            if (file) {
                const validation = validateFileUpload(file);
                if (validation.isValid) {
                    setSelectedFile(file); 
                    onFileSelect(file); 
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Security Protocol Violation',
                        text: validation.error,
                        confirmButtonColor: 'var(--app-color-primary-dark)'
                    });
                }
            } 
        }}
        className={`file-dropzone ${selectedFile ? 'file-dropzone--selected' : isDragging ? 'file-dropzone--active' : ''}`}
      >
        <input 
          type="file" 
          accept=".pdf,.jpg,.jpeg,.docx,.png"
          onChange={handleFileChange} 
          className="app-absolute app-inset-0 opacity-0 app-cursor-pointer app-z-10" 
        />
        
        <div className="d-flex flex-column align-items-center gap-3 app-relative app-z-0">
          {!selectedFile ? (
            <>
              <div className="file-dropzone__icon-box">
                <Upload size={24} strokeWidth={2} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 uppercase tracking-tight">Upload file (Allowed: PDF, JPG, JPEG, DOCX, PNG)</p>
                <p className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mt-1">Drag and drop or click to browse</p>
                 <div className="d-flex align-items-center justify-content-center gap-4 mt-4">
                   <span className="px-2 py-0.5 bg-slate-100 rounded-none text-[11px] font-bold text-slate-500 uppercase tracking-widest">PDF</span>
                   <span className="px-2 py-0.5 bg-slate-100 rounded-none text-[11px] font-bold text-slate-500 uppercase tracking-widest">JPG</span>
                   <span className="px-2 py-0.5 bg-slate-100 rounded-none text-[11px] font-bold text-slate-500 uppercase tracking-widest">JPEG</span>
                   <span className="px-2 py-0.5 bg-slate-100 rounded-none text-[11px] font-bold text-slate-500 uppercase tracking-widest">DOCX</span>
                   <span className="px-2 py-0.5 bg-slate-100 rounded-none text-[11px] font-bold text-slate-500 uppercase tracking-widest">PNG</span>
                   <span className="px-2 py-0.5 bg-slate-100 rounded-none text-[11px] font-bold text-slate-500 uppercase tracking-widest">5MB MAX</span>
                 </div>
              </div>
            </>
          ) : (
            <div className="d-flex align-items-center gap-4 w-100">
              <div className="file-dropzone__preview-icon">
                <FileText size={24} />
              </div>
              <div className="flex-grow-1 text-left min-w-0">
                <p className="text-xs font-bold text-slate-900 uppercase tracking-tight truncate">{selectedFile.name}</p>
                <p className="text-[12px] font-bold uppercase tracking-widest mt-0.5 text-primary-dark">{(selectedFile.size / 1024).toFixed(1)} KB · READY FOR UPLOAD</p>
              </div>
              <AppButton 
                variant="none"
                onClick={removeFile}
                className="file-dropzone__remove-btn"
              >
                <X size={16} strokeWidth={2.5} />
              </AppButton>
            </div>
          )}
        </div>
      </div>
      <div className="d-flex align-items-center gap-2 mt-2 px-1">
        <Info size={12} className="text-slate-400" />
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.15em]">Document will be encrypted upon submission to district vault</p>
      </div>
    </div>
  );
};

export default FileUploadDropzone;

