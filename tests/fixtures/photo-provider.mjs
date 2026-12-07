export const approvedReview = {
  choices: [{ finish_reason: 'stop', message: { content: '{"decision":"approve"}' } }]
};

export function approvedPhotoProvider(render) {
  return (url, init) => {
    if (url === 'https://api.openai.com/v1/moderations') return Response.json({results:[{flagged:false}]});
    if (url === 'https://api.openai.com/v1/chat/completions') return Response.json(approvedReview);
    return render(url, init);
  };
}
