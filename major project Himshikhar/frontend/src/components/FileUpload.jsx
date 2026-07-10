import { useState, useRef } from 'react'
import { FiUploadCloud, FiFile, FiX } from 'react-icons/fi'

function FileUpload({ onFileSelect, accept = '.pdf,.docx,.txt,.zip', maxSize = 16 }) {
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState('')
  const inputRef = useRef(null)

  const maxBytes = maxSize * 1024 * 1024

  const validateFile = (file) => {
    setError('')
    
    // Check file size
    if (file.size > maxBytes) {
      setError(`File too large. Maximum size is ${maxSize}MB.`)
      return false
    }

    // Check file type
    const ext = '.' + file.name.split('.').pop().toLowerCase()
    const allowed = accept.split(',').map(a => a.trim())
    if (!allowed.includes(ext)) {
      setError(`Invalid file type. Accepted: ${accept}`)
      return false
    }

    return true
  }

  const handleFile = (file) => {
    if (validateFile(file)) {
      setSelectedFile(file)
      onFileSelect(file)
    }
  }

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
    setError('')
    onFileSelect(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="file-upload-wrapper">
      <div
        className={`file-upload-zone ${dragActive ? 'drag-active' : ''} ${selectedFile ? 'has-file' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => !selectedFile && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleChange}
          style={{ display: 'none' }}
        />

        {selectedFile ? (
          <div className="file-selected">
            <FiFile className="file-icon" />
            <div className="file-info">
              <span className="file-name">{selectedFile.name}</span>
              <span className="file-size">{formatSize(selectedFile.size)}</span>
            </div>
            <button className="file-remove" onClick={(e) => { e.stopPropagation(); removeFile() }}>
              <FiX />
            </button>
          </div>
        ) : (
          <div className="file-placeholder">
            <FiUploadCloud className="upload-icon" />
            <p className="upload-text">Drag & drop your file here</p>
            <p className="upload-subtext">or click to browse</p>
            <p className="upload-formats">Accepted: PDF, DOCX, TXT, ZIP (max {maxSize}MB)</p>
          </div>
        )}
      </div>

      {error && <p className="file-error">{error}</p>}
    </div>
  )
}

export default FileUpload
