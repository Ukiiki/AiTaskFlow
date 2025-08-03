import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';

interface RealtimeVoiceServer {
  initialize: (server: Server) => void;
}

export function createRealtimeVoiceServer(): RealtimeVoiceServer {
  let wss: WebSocketServer | null = null;

  const initialize = (server: Server) => {
    wss = new WebSocketServer({ 
      server,
      path: '/api/realtime-voice'
    });

    wss.on('connection', (ws) => {
      console.log('Client connected to realtime voice');
      let openaiWs: WebSocket | null = null;

      // Connect to OpenAI Realtime API
      const connectToOpenAI = () => {
        if (!process.env.OPENAI_API_KEY) {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'OpenAI API key not configured'
          }));
          return;
        }

        try {
          // Connect to OpenAI Realtime API
          openaiWs = new WebSocket('wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-10-01', {
            headers: {
              'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
              'OpenAI-Beta': 'realtime=v1'
            }
          });

          openaiWs.onopen = () => {
            console.log('Connected to OpenAI Realtime API');
            
            // Configure the session
            openaiWs?.send(JSON.stringify({
              type: 'session.update',
              session: {
                modalities: ['text', 'audio'],
                instructions: "You are SOL, Chris's AI focus assistant. Help prioritize tasks, provide encouragement, and keep conversations focused on productivity. Be conversational and supportive.",
                voice: 'alloy',
                input_audio_format: 'pcm16',
                output_audio_format: 'pcm16',
                input_audio_transcription: {
                  model: 'whisper-1'
                },
                turn_detection: {
                  type: 'server_vad',
                  threshold: 0.5,
                  prefix_padding_ms: 300,
                  silence_duration_ms: 500
                }
              }
            }));

            ws.send(JSON.stringify({
              type: 'connected',
              message: 'Connected to SOL'
            }));
          };

          openaiWs.onmessage = (event) => {
            try {
              const data = JSON.parse(event.data.toString());
              
              // Forward relevant events to client
              switch (data.type) {
                case 'input_audio_buffer.speech_started':
                  ws.send(JSON.stringify({ type: 'listening_start' }));
                  break;
                case 'input_audio_buffer.speech_stopped':
                  ws.send(JSON.stringify({ type: 'listening_end' }));
                  break;
                case 'conversation.item.input_audio_transcription.completed':
                  ws.send(JSON.stringify({ 
                    type: 'transcript', 
                    text: data.transcript 
                  }));
                  break;
                case 'response.audio.delta':
                  ws.send(JSON.stringify({
                    type: 'audio_chunk',
                    data: data.delta
                  }));
                  break;
                case 'response.audio_transcript.delta':
                  ws.send(JSON.stringify({
                    type: 'response_transcript',
                    text: data.delta
                  }));
                  break;
                case 'response.done':
                  ws.send(JSON.stringify({ type: 'audio_end' }));
                  break;
                case 'error':
                  ws.send(JSON.stringify({
                    type: 'error',
                    message: data.error?.message || 'OpenAI API error'
                  }));
                  break;
              }
            } catch (error) {
              console.error('Error processing OpenAI message:', error);
            }
          };

          openaiWs.onclose = () => {
            console.log('Disconnected from OpenAI Realtime API');
            ws.send(JSON.stringify({
              type: 'disconnected',
              message: 'Disconnected from SOL'
            }));
          };

          openaiWs.onerror = (error) => {
            console.error('OpenAI WebSocket error:', error);
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Connection to OpenAI failed'
            }));
          };

        } catch (error) {
          console.error('Failed to connect to OpenAI:', error);
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Failed to initialize voice connection'
          }));
        }
      };

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          
          switch (data.type) {
            case 'start_session':
              connectToOpenAI();
              break;
            case 'audio_chunk':
              // Forward audio data to OpenAI
              if (openaiWs?.readyState === WebSocket.OPEN) {
                openaiWs.send(JSON.stringify({
                  type: 'input_audio_buffer.append',
                  audio: data.data
                }));
              }
              break;
            case 'end_session':
              if (openaiWs?.readyState === WebSocket.OPEN) {
                openaiWs.close();
              }
              break;
          }
        } catch (error) {
          console.error('Error processing client message:', error);
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Error processing message'
          }));
        }
      });

      ws.on('close', () => {
        console.log('Client disconnected from realtime voice');
        if (openaiWs?.readyState === WebSocket.OPEN) {
          openaiWs.close();
        }
      });
    });
  };

  return { initialize };
}