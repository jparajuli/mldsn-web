import { EMAIL } from "../links.js";

// DRAFT: remove the notice below once the organisers have approved the text.
export default function CodeOfConduct() {
  return (
    <div className="wrap page">
      <h1>Code of conduct</h1>
      <p className="error">Draft for review. The organisers have not yet approved this text.</p>
      <div className="prose">
        <p>We want MLDSN Nepal to be a place where anyone can learn, ask questions and share work. This applies to everyone who takes part: members, speakers, organisers, volunteers and sponsors.</p>
        <p>It covers our workshops and webinars, our Facebook page and other online spaces, email and messages between members, and social gatherings connected to our events.</p>

        <h2>What we expect</h2>
        <ul>
          <li>Treat people with respect, whatever their gender, caste, ethnicity, religion, language, disability, age, sexual orientation, region or level of experience.</li>
          <li>Welcome beginners. No question is too basic.</li>
          <li>Disagree with ideas, not with the person. Give feedback that helps.</li>
          <li>Give credit for other people's work, data, code and writing.</li>
          <li>Ask before you photograph, record or share someone, their screen or their contact details.</li>
          <li>Handle data responsibly, especially data about people.</li>
        </ul>

        <h2>What we do not accept</h2>
        <ul>
          <li>Harassment, bullying, threats or intimidation.</li>
          <li>Insulting or discriminatory comments, jokes or images.</li>
          <li>Unwelcome sexual attention, or unwanted physical contact.</li>
          <li>Publishing someone's private information without permission.</li>
          <li>Plagiarism, or presenting others' work as your own.</li>
          <li>Spam, or using members' contact details for advertising or recruiting without their consent.</li>
          <li>Repeatedly disrupting talks or discussions.</li>
        </ul>

        <h2>How to report a problem</h2>
        <p>Tell an organiser at the event, or write to <a href={`mailto:${EMAIL}?subject=Code%20of%20conduct`}>{EMAIL}</a>. Say what happened, when and where, and who was there if you know. You can report something you saw happen to someone else.</p>
        <p>If anyone is in immediate danger, contact the police or emergency services first.</p>

        <h2>What organisers will do</h2>
        <p>We will listen, keep the report private and share it only with those who need to handle it. An organiser who is involved in a report will take no part in deciding it.</p>
        <p>Depending on what happened, we may talk to the person, give a warning, ask them to leave an event, remove their posts, or end their membership. No one will be penalised for reporting in good faith.</p>
      </div>
    </div>
  );
}
