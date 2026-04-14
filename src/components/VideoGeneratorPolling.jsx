import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export default function VideoGeneratorPolling() {
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState(6);
  const [isGenerating, setIsGenerating] = useState(false);
  const [taskId, setTaskId] = useState(null);
  const [status, setStatus] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);

  // Poll for status every 5 seconds
  useEffect(() => {
    if (!taskId || status === 'SUCCEEDED' || status === 'FAILED') {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const response = await base44.functions.invoke('checkVideoStatus', { task_id: taskId });
        const { status: newStatus, output_video_url, error: apiError, progress: newProgress } = response.data;

        setStatus(newStatus);
        setProgress(newProgress || 0);

        if (apiError) {
          setError(apiError);
        }

        if (output_video_url) {
          setVideoUrl(output_video_url);
        }

        if (newStatus === 'FAILED') {
          setIsGenerating(false);
        }

        if (newStatus === 'SUCCEEDED') {
          setIsGenerating(false);
        }
      } catch (err) {
        console.error('Error checking status:', err);
        setError('Failed to check video status');
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [taskId, status]);

  const handleGenerateVideo = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    setError(null);
    setIsGenerating(true);
    setVideoUrl(null);
    setStatus(null);
    setProgress(0);

    try {
      const response = await base44.functions.invoke('startVideoGeneration', {
        promptText: prompt,
        duration: Math.min(duration, 30),
      });

      const { task_id } = response.data;
      setTaskId(task_id);
      setStatus('QUEUED');
    } catch (err) {
      setError(err.message || 'Failed to start video generation');
      setIsGenerating(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>AI Video Generator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Input Section */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Video Prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isGenerating}
              placeholder="Describe the video you want to generate..."
              className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Duration (seconds)</label>
            <Input
              type="number"
              min="1"
              max="30"
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value) || 6)}
              disabled={isGenerating}
            />
          </div>

          <Button
            onClick={handleGenerateVideo}
            disabled={isGenerating}
            className="w-full"
          >
            {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isGenerating ? 'Generating Video...' : 'Generate Video'}
          </Button>
        </div>

        {/* Status Section */}
        {taskId && (
          <div className="space-y-4 border-t pt-6">
            <div className="space-y-2">
              <p className="text-sm font-medium">Status: {status || 'Loading...'}</p>
              {progress > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>

            {/* Success */}
            {videoUrl && status === 'SUCCEEDED' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="h-5 w-5" />
                  <span>Video ready!</span>
                </div>
                <video
                  src={videoUrl}
                  controls
                  className="w-full rounded-lg bg-black"
                />
                <a
                  href={videoUrl}
                  download
                  className="inline-block px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Download Video
                </a>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-red-600 p-3 bg-red-50 rounded-lg">
                <AlertCircle className="h-5 w-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Generating */}
            {isGenerating && (
              <div className="flex items-center gap-2 text-blue-600">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Your video is being generated...</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}