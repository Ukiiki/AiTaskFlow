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
      console.log('New realtime voice connection');
      let openaiWs: WebSocket | null = null;

      // Connect to OpenAI Realtime API
      const connectToOpenAI = () => {
        const openaiUrl = 'wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-10-01';
        openaiWs = new WebSocket(openaiUrl, {
          headers: {
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            'OpenAI-Beta': 'realtime=v1'
          }
        });

        openaiWs.on('open', () => {
          console.log('Connected to OpenAI Realtime API');
          
          // Configure the session
          openaiWs?.send(JSON.stringify({
            type: 'session.update',
            session: {
              modalities: ['text', 'audio'],
              instructions: `You are SOL, Chris's AI focus assistant. You help prioritize tasks, manage projects, and maintain focus. 
              
              Be conversational, helpful, and encouraging. Keep responses concise but actionable.
              
              When Chris asks about tasks or priorities, help him focus on high-priority items with approaching deadlines.
              You can help create tasks, suggest what to work on next, and provide motivational support.
              
              Speak naturally and be supportive - you're his productivity partner.`,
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
                silence_duration_ms: 200
              },
              tools: [],
              tool_choice: 'auto',
              temperature: 0.7,
              max_response_output_tokens: 4096
            }
          }));

          ws.send(JSON.stringify({
            type: 'connected',
            message: 'SOL is ready to chat!'
          }));
        });

        openaiWs.on('message', (data) => {
          try {
            const message = JSON.parse(data.toString());
            
            switch (message.type) {
              case 'input_audio_buffer.speech_started':
                ws.send(JSON.stringify({
                  type: 'listening_start'
                }));
                break;
                
              case 'input_audio_buffer.speech_stopped':
                ws.send(JSON.stringify({
                  type: 'listening_end'
                }));
                break;
                
              case 'conversation.item.input_audio_transcription.completed':
                ws.send(JSON.stringify({
                  type: 'transcript',
                  text: message.transcript
                }));
                break;
                
              case 'response.audio.delta':
                // Forward audio chunks to client
                ws.send(JSON.stringify({
                  type: 'audio_chunk',
                  data: message.delta
                }));
                break;
                
              case 'response.audio_transcript.delta':
                ws.send(JSON.stringify({
                  type: 'response_transcript',
                  text: message.delta
                }));
                break;
                
              case 'response.done':
                ws.send(JSON.stringify({
                  type: 'response_complete'
                }));
                break;
                
              case 'error':
                ws.send(JSON.stringify({
                  type: 'error',
                  message: message.error?.message || 'Unknown error occurred'
                }));
                break;
            }
          } catch (error) {
            console.error('Error processing OpenAI message:', error);
          }
        });

        openaiWs.on('error', (error) => {
          console.error('OpenAI WebSocket error:', error);
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Connection to SOL failed. Please try again.'
          }));
        });

        openaiWs.on('close', () => {
          console.log('OpenAI connection closed');
        });
      };

      // Handle client messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          
          switch (message.type) {
            case 'start_conversation':
              connectToOpenAI();
              break;
              
            case 'audio_chunk':
              // Forward audio to OpenAI
              if (openaiWs?.readyState === WebSocket.OPEN) {
                openaiWs.send(JSON.stringify({
                  type: 'input_audio_buffer.append',
                  audio: message.data
                }));
              }
              break;
              
            case 'text_message':
              // Send text message to OpenAI
              if (openaiWs?.readyState === WebSocket.OPEN) {
                openaiWs.send(JSON.stringify({
                  type: 'conversation.item.create',
                  item: {
                    type: 'message',
                    role: 'user',
                    content: [
                      {
                        type: 'input_text',
                        text: message.text
                      }
                    ]
                  }
                }));
                
                openaiWs.send(JSON.stringify({
                  type: 'response.create'
                }));
              }
              break;
          }
        } catch (error) {
          console.error('Error processing client message:', error);
        }
      });

      ws.on('close', () => {
        console.log('Client disconnected from realtime voice');
        if (openaiWs?.readyState === WebSocket.OPEN) {
          openaiWs.close();
        }
      });

      ws.on('error', (error) => {
        console.error('Client WebSocket error:', error);
      });
    });
  };

  return { initialize };
}