-- Create storage bucket for releases
INSERT INTO storage.buckets (id, name, public) VALUES ('releases', 'releases', false);

-- Create policies for release files
CREATE POLICY "Users can upload release files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'releases');

CREATE POLICY "Users can view release files" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'releases');

CREATE POLICY "Users can update release files" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'releases');

CREATE POLICY "Users can delete release files" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'releases');

-- Create activity logs table for tracking activities
CREATE TABLE public.activity_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  entity_name TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for activity logs
CREATE POLICY "Allow all operations on activity_logs" 
ON public.activity_logs 
FOR ALL 
USING (true);