
import React, { useState, useCallback, useRef } from 'react';
import { ArchiveIcon, CheckCircleIcon, UploadCloudIcon, XCircleIcon } from './components/Icons';

// Make TypeScript aware of the globally available libraries from the CDN
declare const JSZip: any;
declare const saveAs: any;

type Status = 'idle' | 'dragging' | 'processing' | 'success' | 'error';

const App: React.FC = () => {
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState<string>('');
  const [extractedFileCount, setExtractedFileCount] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (file && (file.type === 'application/zip' || file.type === 'application/x-zip-compressed' || file.name.endsWith('.zip'))) {
      setZipFile(file);
      setStatus('idle');
      setMessage('');
    } else {
      setZipFile(null);
      setStatus('error');
      setMessage('Invalid file type. Please drop a .zip file.');
    }
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setStatus('dragging');
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setStatus('idle');
  }, []);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setStatus('idle');
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      handleFile(event.dataTransfer.files[0]);
      event.dataTransfer.clearData();
    }
  }, [handleFile]);

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      handleFile(event.target.files[0]);
    }
  }, [handleFile]);

  const handleUnzip = async () => {
    if (!zipFile) return;

    setStatus('processing');
    setMessage('Reading your zip file...');

    try {
      const zip = await JSZip.loadAsync(zipFile);
      const filesToExtract = Object.values(zip.files).filter((file: any) => !file.dir);
      let extractedCount = 0;
      setMessage(`Found ${filesToExtract.length} files. Unzipping...`);

      for (const relativePath in zip.files) {
        if (!zip.files[relativePath].dir) {
          const fileData = await zip.files[relativePath].async('blob');
          saveAs(fileData, relativePath);
          extractedCount++;
        }
      }
      
      setExtractedFileCount(extractedCount);
      setStatus('success');
      setMessage(`Successfully unzipped ${extractedCount} files! Check your downloads folder.`);

    } catch (e) {
      setStatus('error');
      setMessage('This file appears to be corrupted or is not a valid .zip file.');
      console.error(e);
    }
  };

  const resetState = () => {
    setZipFile(null);
    setStatus('idle');
    setMessage('');
    setExtractedFileCount(0);
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const renderContent = () => {
    switch (status) {
      case 'processing':
        return (
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin border-blue-500 mx-auto mb-4"></div>
            <p className="text-lg font-medium text-slate-300">Unzipping...</p>
            <p className="text-sm text-slate-400 mt-2">{message}</p>
          </div>
        );
      case 'success':
        return (
          <div className="text-center">
            <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-100">Success!</h3>
            <p className="text-slate-300 mt-2">{message}</p>
            <button
              onClick={resetState}
              className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200"
            >
              Unzip Another File
            </button>
          </div>
        );
      case 'error':
         return (
          <div className="text-center">
            <XCircleIcon className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-100">Error</h3>
            <p className="text-slate-300 mt-2">{message}</p>
            <button
              onClick={resetState}
              className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors duration-200"
            >
              Try Again
            </button>
          </div>
        );
      default:
        if (zipFile) {
          return (
            <div className="text-center">
              <ArchiveIcon className="w-16 h-16 text-blue-400 mx-auto mb-4" />
              <p className="font-semibold text-slate-100 truncate" title={zipFile.name}>{zipFile.name}</p>
              <p className="text-sm text-slate-400">{formatBytes(zipFile.size)}</p>
              <div className="flex justify-center space-x-4 mt-6">
                <button
                  onClick={resetState}
                  className="bg-slate-600 hover:bg-slate-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUnzip}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors duration-200"
                >
                  Unzip File
                </button>
              </div>
            </div>
          );
        } else {
          return (
            <div
              className={`w-full h-full flex flex-col items-center justify-center text-center p-8 border-4 border-dashed rounded-2xl transition-colors duration-300 ${status === 'dragging' ? 'border-blue-500 bg-slate-700/50' : 'border-slate-600 hover:border-slate-500'}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <UploadCloudIcon className="w-16 h-16 text-slate-400 mb-4" />
              <p className="text-xl font-bold text-slate-200">Drag & Drop your .zip file</p>
              <p className="text-slate-400 mt-2">or</p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 bg-slate-700 hover:bg-slate-600 text-slate-100 font-bold py-2 px-4 rounded-lg transition-colors duration-200"
              >
                Browse Files
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                className="hidden"
                accept=".zip,application/zip,application/x-zip-compressed"
              />
            </div>
          );
        }
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 text-white">
      <div className="w-full max-w-lg">
        <header className="text-center mb-8">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-100 sm:text-5xl">Zip Extractor</h1>
            <p className="mt-4 text-lg text-slate-400">The simplest way to unzip your files.</p>
        </header>
        <main className="bg-slate-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-6 min-h-[20rem] flex items-center justify-center">
          {renderContent()}
        </main>
        <footer className="text-center mt-8 text-slate-500 text-sm">
            <p>Your files are processed entirely on your computer and are never uploaded to any server.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
