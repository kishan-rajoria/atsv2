@echo off
echo Starting AWS deployment...

echo Step 1: Deploy Backend to Elastic Beanstalk
cd backend
call eb deploy
cd ..

echo Step 2: Deploy Frontend to S3
cd frontend
call aws s3 sync . s3://your-genai-frontend-bucket --delete
cd ..

echo Step 3: Invalidate CloudFront cache (if using CloudFront)
call aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"

echo Deployment complete!
echo Backend URL: Check Elastic Beanstalk console
echo Frontend URL: Check S3 static website or CloudFront URL