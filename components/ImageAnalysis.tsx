
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { analyzeImage } from '../services/geminiService';
import { UploadIcon, ImageIcon, LoaderIcon, AlertTriangleIcon, TrashIcon } from './icons';

// Helper function to convert file to base64
const fileToBase64 = (file: File): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const [header, base64] = result.split(',');
      if (!base64) {
        reject(new Error("Invalid file format: Could not find base64 data."));
        return;
      }
      const mimeTypeMatch = header.match(/:(.*?);/);
      if (!mimeTypeMatch || !mimeTypeMatch[1]) {
        reject(new Error("Invalid file format: Could not determine mime type."));
        return;
      }
      const mimeType = mimeTypeMatch[1];
      resolve({ base64, mimeType });
    };
    reader.onerror = error => reject(error);
  });
};

export const ImageAnalysis: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const previewUrl = useMemo(() => {
    if (imageFile) {
      return URL.createObjectURL(imageFile);
    }
    return null;
  }, [imageFile]);

  // Clean up the object URL to prevent memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Reset state for new image
      setImageFile(file);
      setError(null);
      setAnalysis(null);
    }
  };

  const handleAnalyze = useCallback(async () => {
    if (!imageFile) return;

    setIsLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      const { base64, mimeType } = await fileToBase64(imageFile);
      const result = await analyzeImage(base64, mimeType);
      setAnalysis(result);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unexpected error occurred.';
      setError(`Failed to analyze image. ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  }, [imageFile]);
  
  const handleRemoveImage = () => {
      setImageFile(null);
      setError(null);
      setAnalysis(null);
  };

  return (
    <main className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl shadow-cyan-500/10 p-6 border border-gray-700">
      <div className="flex items-center gap-2 mb-4">
        <ImageIcon className="w-6 h-6 text-cyan-400" />
        <h2 className="text-xl font-semibold text-white">Image Analysis</h2>
      </div>

      {!imageFile ? (
        <div className="relative block w-full border-2 border-gray-600 border-dashed rounded-lg p-12 text-center hover:border-gray-500 transition-colors duration-200">
          <input
            id="image-upload"
            type="file"
            accept="image/png, image/jpeg, image/webp, image/gif"
            onChange={handleImageChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label="Upload image"
          />
          <label htmlFor="image-upload" className="cursor-pointer">
            <UploadIcon className="mx-auto h-12 w-12 text-gray-400" />
            <span className="mt-2 block text-sm font-medium text-gray-300">
              Upload a photo
            </span>
            <span className="block text-xs text-gray-500">PNG, JPG, GIF, WEBP</span>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative group">
              <img src={previewUrl!} alt="Selected preview" className="w-full max-h-80 object-contain rounded-lg bg-black/20" />
              <button
                  onClick={handleRemoveImage}
                  className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Remove image"
              >
                  <TrashIcon className="w-5 h-5" />
              </button>
          </div>
          <button
            onClick={handleAnalyze}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-cyan-600 text-white font-semibold rounded-lg hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-cyan-500 transition-all duration-300 disabled:bg-cyan-800 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <LoaderIcon className="w-5 h-5 animate-spin" />
                <span>Analyzing Image...</span>
              </>
            ) : (
              <span>Analyze Image</span>
            )}
          </button>
        </div>
      )}

      <div className="mt-6 min-h-[150px]">
        {isLoading && (
            <div className="text-center text-cyan-400 p-8 border-2 border-dashed border-cyan-500/30 rounded-lg animate-pulse">
                <LoaderIcon className="w-10 h-10 mx-auto mb-3 animate-spin" />
                <h3 className="font-semibold text-lg text-cyan-300">Analyzing Image...</h3>
                <p className="text-sm">Our AI is inspecting the image content.</p>
            </div>
        )}
        {error && (
            <div className="text-center text-red-400 p-8 border-2 border-solid border-red-500/30 rounded-lg bg-red-500/10">
                <AlertTriangleIcon className="w-10 h-10 mx-auto mb-3" />
                <h3 className="font-semibold text-lg text-red-300">Analysis Failed</h3>
                <p className="text-sm">{error}</p>
            </div>
        )}
        {analysis && !isLoading && (
            <div className="p-4 bg-gray-900/50 rounded-lg ring-1 ring-gray-700 animate-pop-in">
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Analysis Result</h3>
                <div className="text-gray-300 whitespace-pre-wrap font-sans text-sm leading-relaxed">{analysis}</div>
            </div>
        )}
      </div>
    </main>
  );
};
