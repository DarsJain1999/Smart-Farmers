import React, { useState } from 'react';
import { Search, Loader2, AlertCircle, X, Check, ArrowLeft, ArrowRight, Upload, Info } from 'lucide-react';

// ==========================================
// 1. BUTTON COMPONENT
// ==========================================
export const Button = ({
  children,
  onClick,
  type = 'button',
  variant = 'primary', // primary, secondary, outlined, ghost, danger
  loading = false,
  disabled = false,
  fullWidth = false,
  icon: Icon = null,
  className = '',
  ...props
}) => {
  const getVariantClass = () => {
    switch (variant) {
      case 'primary': return 'btn-agro-primary';
      case 'secondary': return 'btn-agro-secondary';
      case 'outlined': return 'btn-agro-outlined';
      case 'ghost': return 'btn-agro-ghost';
      case 'danger': return 'btn-agro-danger';
      default: return 'btn-agro-primary';
    }
  };

  const dangerStyle = variant === 'danger' ? {
    backgroundColor: 'var(--error)',
    color: 'var(--on-error)'
  } : {};

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        width: fullWidth ? '100%' : 'auto',
        opacity: (disabled || loading) ? 0.6 : 1,
        cursor: (disabled || loading) ? 'not-allowed' : 'pointer',
        ...dangerStyle
      }}
      className={`btn-agro ${getVariantClass()} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="animate-spin" size={16} />
      ) : Icon ? (
        <Icon size={16} />
      ) : null}
      {children}
    </button>
  );
};

// ==========================================
// 2. INPUT COMPONENT
// ==========================================
export const Input = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  touched,
  placeholder,
  className = '',
  required = false,
  icon: Icon = null,
  ...props
}) => {
  return (
    <div className={`form-group ${className}`} style={{ width: '100%' }}>
      {label && (
        <label htmlFor={name} className="form-label">
          {label} {required && <span style={{ color: 'var(--error)' }}>*</span>}
        </label>
      )}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        {Icon && (
          <div style={{ position: 'absolute', left: '12px', color: 'var(--outline)' }}>
            <Icon size={18} />
          </div>
        )}
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          className="form-control"
          style={{
            paddingLeft: Icon ? '38px' : '14px',
            borderColor: (error && touched) ? 'var(--error)' : undefined
          }}
          {...props}
        />
      </div>
      {error && touched && (
        <div className="form-error flex-center" style={{ justifyContent: 'flex-start', gap: '4px' }}>
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 3. CARD COMPONENT
// ==========================================
export const Card = ({
  children,
  onClick,
  className = '',
  elevation = 1, // 0, 1, 2, 3
  padding = 'var(--spacing-lg)',
  style = {}
}) => {
  const getElevation = () => {
    switch (elevation) {
      case 0: return 'var(--elevation-0)';
      case 1: return 'var(--elevation-1)';
      case 2: return 'var(--elevation-2)';
      case 3: return 'var(--elevation-3)';
      default: return 'var(--elevation-1)';
    }
  };

  return (
    <div
      onClick={onClick}
      className={`card-premium ${className}`}
      style={{
        boxShadow: getElevation(),
        padding: padding,
        cursor: onClick ? 'pointer' : 'default',
        ...style
      }}
    >
      {children}
    </div>
  );
};

// ==========================================
// 4. BADGE COMPONENT
// ==========================================
export const Badge = ({
  children,
  type = 'success', // success, warning, danger, info
  className = '',
  style = {}
}) => {
  const getBadgeClass = () => {
    switch (type) {
      case 'success': return 'badge-agro-success';
      case 'warning': return 'badge-agro-warning';
      case 'danger': return 'badge-agro-danger';
      case 'info': return 'badge-agro-info';
      default: return 'badge-agro-success';
    }
  };

  return (
    <span className={`badge-agro ${getBadgeClass()} ${className}`} style={style}>
      {children}
    </span>
  );
};

// ==========================================
// 5. LOADER COMPONENT
// ==========================================
export const Loader = ({
  size = 'medium', // small, medium, large
  text = 'Loading marketplace data...',
  fullScreen = false
}) => {
  const getSpinnerSize = () => {
    if (size === 'small') return 24;
    if (size === 'large') return 48;
    return 36;
  };

  const loaderContent = (
    <div className="flex-center" style={{ flexDirection: 'column', gap: 'var(--spacing-md)' }}>
      <Loader2 className="animate-spin" size={getSpinnerSize()} style={{ color: 'var(--primary)' }} />
      {text && <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--on-surface-variant)' }}>{text}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex-center" style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
        zIndex: 9999,
        backdropFilter: 'blur(4px)'
      }}>
        {loaderContent}
      </div>
    );
  }

  return <div style={{ padding: 'var(--spacing-xl) 0', width: '100%' }} className="flex-center">{loaderContent}</div>;
};

// ==========================================
// 6. ALERT COMPONENT
// ==========================================
export const Alert = ({
  message,
  type = 'error', // success, error, warning, info
  onClose,
  className = ''
}) => {
  if (!message) return null;

  const getColors = () => {
    switch (type) {
      case 'success': return { bg: '#e8f5e9', border: '#81c784', text: '#2e7d32' };
      case 'error': return { bg: '#ffebee', border: '#e57373', text: '#c62828' };
      case 'warning': return { bg: '#fff3e0', border: '#ffb74d', text: '#ef6c00' };
      case 'info': return { bg: '#e3f2fd', border: '#64b5f6', text: '#1565c0' };
      default: return { bg: '#ffebee', border: '#e57373', text: '#c62828' };
    }
  };

  const colors = getColors();

  return (
    <div
      className={`flex-center ${className}`}
      style={{
        backgroundColor: colors.bg,
        border: `1.5px solid ${colors.border}`,
        borderRadius: 'var(--rounded-md)',
        padding: '12px 16px',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 'var(--spacing-md)',
        animation: 'slideIn 0.3s ease'
      }}
    >
      <div className="flex-center" style={{ gap: '10px', justifyContent: 'flex-start' }}>
        <AlertCircle size={18} style={{ color: colors.text }} />
        <span style={{ fontSize: '13.5px', fontWeight: 500, color: colors.text }}>{message}</span>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: colors.text }}
          className="flex-center"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};

// ==========================================
// 7. MODAL COMPONENT
// ==========================================
export const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md' // sm, md, lg
}) => {
  if (!isOpen) return null;

  const getWidth = () => {
    if (size === 'sm') return '400px';
    if (size === 'lg') return '800px';
    return '550px';
  };

  return (
    <div className="flex-center" style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(26, 28, 28, 0.55)',
      backdropFilter: 'blur(5px)',
      zIndex: 1000,
      padding: 'var(--spacing-md)'
    }}>
      <div
        className="card-premium"
        style={{
          width: '100%',
          maxWidth: getWidth(),
          backgroundColor: 'var(--surface)',
          padding: 'var(--spacing-xl)',
          borderRadius: 'var(--rounded-xl)',
          boxShadow: 'var(--elevation-modal)',
          maxHeight: '90vh',
          overflowY: 'auto',
          animation: 'scaleUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)'
        }}
      >
        <div className="flex-center" style={{ justifyContent: 'space-between', marginBottom: 'var(--spacing-lg)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--on-surface)' }}>{title}</h3>
          {onClose && (
            <button
              onClick={onClose}
              style={{
                background: 'var(--surface-container-low)',
                border: 'none',
                cursor: 'pointer',
                borderRadius: 'var(--rounded-full)',
                padding: '6px',
                color: 'var(--on-surface-variant)'
              }}
              className="flex-center"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
};

// ==========================================
// 8. SEARCH BAR COMPONENT
// ==========================================
export const SearchBar = ({
  placeholder = 'Search high-grade crops, grains...',
  value,
  onChange,
  onSearch,
  style = {}
}) => {
  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%', ...style }}>
      <Search
        size={18}
        style={{
          position: 'absolute',
          left: '14px',
          color: 'var(--outline)'
        }}
      />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onKeyDown={(e) => e.key === 'Enter' && onSearch && onSearch()}
        className="form-control"
        style={{
          paddingLeft: '42px',
          paddingRight: '14px',
          height: '46px',
          borderRadius: 'var(--rounded-md)',
          boxShadow: 'var(--elevation-1)'
        }}
      />
    </div>
  );
};

// ==========================================
// 9. PAGINATION COMPONENT
// ==========================================
export const Pagination = ({
  currentPage = 1,
  totalPages = 1,
  onPageChange
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex-center" style={{ gap: '12px', padding: 'var(--spacing-lg) 0' }}>
      <Button
        variant="outlined"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="flex-center"
      >
        <ArrowLeft size={16} />
        <span>Prev</span>
      </Button>
      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--on-surface-variant)' }}>
        Page {currentPage} of {totalPages}
      </span>
      <Button
        variant="outlined"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="flex-center"
      >
        <span>Next</span>
        <ArrowRight size={16} />
      </Button>
    </div>
  );
};

// ==========================================
// 10. EMPTY STATE COMPONENT
// ==========================================
export const EmptyState = ({
  title = 'No records found',
  description = 'Try adjusting your active marketplace filters or adding a new agricultural request.',
  icon: Icon = Info,
  actionText,
  onActionClick
}) => {
  return (
    <div
      className="card-premium flex-center"
      style={{
        flexDirection: 'column',
        padding: 'var(--spacing-xxl) var(--spacing-xl)',
        textAlign: 'center',
        boxShadow: 'var(--elevation-1)',
        backgroundColor: 'var(--surface-container-low)',
        border: '1.5px dashed var(--outline-variant)'
      }}
    >
      <div
        className="flex-center"
        style={{
          width: '64px',
          height: '64px',
          borderRadius: 'var(--rounded-full)',
          backgroundColor: 'rgba(13, 99, 27, 0.08)',
          color: 'var(--primary)',
          marginBottom: 'var(--spacing-lg)'
        }}
      >
        <Icon size={28} />
      </div>
      <h4 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--on-surface)', marginBottom: 'var(--spacing-sm)' }}>
        {title}
      </h4>
      <p style={{ fontSize: '13.5px', color: 'var(--on-surface-variant)', maxWidth: '420px', marginBottom: 'var(--spacing-lg)' }}>
        {description}
      </p>
      {actionText && onActionClick && (
        <Button variant="primary" onClick={onActionClick}>
          {actionText}
        </Button>
      )}
    </div>
  );
};

// ==========================================
// 11. UPLOAD COMPONENT
// ==========================================
export const UploadComponent = ({
  onUpload,
  label = 'Upload product documents or image galleries',
  maxFiles = 10,
  maxSizeMB = 20,
  allowedTypes = ['image/jpeg', 'image/png', 'application/pdf']
}) => {
  const [files, setFiles] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = (e) => {
    setErrorMsg('');
    const selectedFiles = Array.from(e.target.files);

    if (files.length + selectedFiles.length > maxFiles) {
      setErrorMsg(`Enterprise rules restriction: Maximum ${maxFiles} upload files allowed.`);
      return;
    }

    const validated = [];
    for (const file of selectedFiles) {
      // 1. Type validation
      if (!allowedTypes.includes(file.type)) {
        setErrorMsg(`Format restricted. Allowed file extensions: JPG, PNG, PDF.`);
        return;
      }
      // 2. Size validation
      if (file.size > maxSizeMB * 1024 * 1024) {
        setErrorMsg(`File size exceeds premium threshold. Max allowed: ${maxSizeMB}MB.`);
        return;
      }
      validated.push(file);
    }

    const updated = [...files, ...validated];
    setFiles(updated);

    // Dynamic mock storage URLs generator
    const mockUrls = updated.map(f => `https://agro-marketplace-storage.cloud/${f.name.replace(/[^a-z0-9.]/gi, '_')}`);
    onUpload(mockUrls);
  };

  const removeFile = (idx) => {
    const updated = [...files];
    updated.splice(idx, 1);
    setFiles(updated);

    const mockUrls = updated.map(f => `https://agro-marketplace-storage.cloud/${f.name.replace(/[^a-z0-9.]/gi, '_')}`);
    onUpload(mockUrls);
  };

  return (
    <div style={{ width: '100%', marginBottom: 'var(--spacing-md)' }}>
      {label && <label className="form-label">{label}</label>}
      <div
        className="flex-center"
        style={{
          border: '1.5px dashed var(--outline-variant)',
          borderRadius: 'var(--rounded-md)',
          padding: '24px',
          flexDirection: 'column',
          backgroundColor: 'var(--surface-container-low)',
          cursor: 'pointer',
          position: 'relative'
        }}
      >
        <Upload size={32} style={{ color: 'var(--primary)', marginBottom: '10px' }} />
        <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--on-surface)', marginBottom: '4px' }}>
          Drag & drop or Click to browse files
        </p>
        <p style={{ fontSize: '11px', color: 'var(--on-surface-variant)' }}>
          JPG, PNG, PDF formats up to {maxSizeMB}MB (Max {maxFiles} files)
        </p>
        <input
          type="file"
          multiple
          onChange={handleFileChange}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0,
            cursor: 'pointer'
          }}
        />
      </div>

      {errorMsg && (
        <div className="form-error flex-center" style={{ justifyContent: 'flex-start', gap: '4px', marginTop: '6px' }}>
          <AlertCircle size={14} />
          <span>{errorMsg}</span>
        </div>
      )}

      {files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '12px' }}>
          {files.map((file, idx) => (
            <div
              key={idx}
              className="flex-center"
              style={{
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: 'var(--rounded-sm)',
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--surface-container-high)'
              }}
            >
              <span style={{ fontSize: '12.5px', fontWeight: 500, color: 'var(--on-surface)' }}>
                {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
              </span>
              <button
                type="button"
                onClick={() => removeFile(idx)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--error)' }}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
