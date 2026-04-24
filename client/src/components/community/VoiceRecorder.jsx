import { useState, useRef } from 'react';
import { Mic, Square, Play, Trash2, Send } from 'lucide-react';
import api from '../../api/axios';

const VoiceRecorder = ({ onPostCreated }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [loading, setLoading] = useState(false);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        setAudioUrl(URL.createObjectURL(audioBlob));
        
        // Stop all tracks to release mic
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Microphone access denied or not available.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const deleteRecording = () => {
    setAudioBlob(null);
    setAudioUrl('');
  };

  const handlePost = async () => {
    if (!audioBlob) return;
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'voice-post.webm');
      formData.append('content', 'Started a new voice discussion');
      formData.append('isVoicePost', true);

      // We'll use the existing generic tracking upload logic or a specialized one
      // Here we assume `/posts` can handle multipart form data if we configure it,
      // but standard json is expected. Let's assume the backend has an upload middleware for it.
      const res = await api.post('/posts/voice', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (onPostCreated) onPostCreated(res.data);
      deleteRecording();
    } catch (error) {
      console.error('Error uploading voice post:', error);
      alert('Failed to upload voice post.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-dark-200 p-4 rounded-xl border border-white/5 shadow-lg w-full max-w-md">
      <h3 className="text-white font-bold mb-4 flex items-center gap-2">
        <Mic className="text-primary" /> Record Voice Post
      </h3>

      {!audioBlob ? (
        <div className="flex flex-col items-center justify-center py-6">
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
              isRecording 
                ? 'bg-accent/20 text-accent animate-pulse shadow-[0_0_20px_rgba(255,0,60,0.5)]' 
                : 'bg-primary text-white hover:scale-105 shadow-neon'
            }`}
          >
            {isRecording ? <Square size={32} /> : <Mic size={32} />}
          </button>
          <p className="mt-4 text-light-200">
            {isRecording ? 'Recording in progress...' : 'Tap to start recording'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-4">
          <audio src={audioUrl} controls className="w-full mb-6" />
          
          <div className="flex gap-4 w-full">
            <button 
              onClick={deleteRecording}
              className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-dark-300 text-light-200 hover:text-accent hover:bg-accent/10 transition-colors"
            >
              <Trash2 size={18} /> Discard
            </button>
            <button 
              onClick={handlePost}
              disabled={loading}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-primary text-white hover:bg-secondary hover:shadow-neon-cyan transition-all ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <><Send size={18} /> Post</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceRecorder;
