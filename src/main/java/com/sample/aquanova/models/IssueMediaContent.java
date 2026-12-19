package com.sample.aquanova.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "issue_media_content")
public class IssueMediaContent {

    @Id
    @Column(name = "issue_media_id")
    private Long issueMediaId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "issue_media_id")
    private IssueMedia media;

    @Lob
    @Column(name = "content", nullable = false, columnDefinition = "LONGBLOB")
    private byte[] content;

    protected IssueMediaContent() {
    }

    public IssueMediaContent(IssueMedia media, byte[] content) {
        this.media = media;
        this.content = content;
    }

    public Long getIssueMediaId() {
        return issueMediaId;
    }

    public IssueMedia getMedia() {
        return media;
    }

    public byte[] getContent() {
        return content;
    }

    public void setContent(byte[] content) {
        this.content = content;
    }
}
